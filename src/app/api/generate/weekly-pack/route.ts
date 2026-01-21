import { NextRequest, NextResponse } from 'next/server';
import { Client, WorkItem, WeeklyPackContent } from '@/lib/types';

interface RequestBody {
  client: Client;
  workItems: WorkItem[];
  periodStart: string;
  periodEnd: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: RequestBody = await request.json();
    const { client, workItems, periodStart, periodEnd } = body;

    if (!client || !workItems || workItems.length === 0) {
      return NextResponse.json(
        { error: 'Missing client or work items' },
        { status: 400 }
      );
    }

    // Check if OpenAI API key is available
    const openaiKey = process.env.OPENAI_API_KEY;

    let pack: WeeklyPackContent;

    if (openaiKey) {
      try {
        pack = await generateWithOpenAI(openaiKey, client, workItems, periodStart, periodEnd);
      } catch (error) {
        console.error('OpenAI generation failed, using fallback:', error);
        pack = generateFallback(client, workItems, periodStart, periodEnd);
      }
    } else {
      // Fallback to deterministic generation
      pack = generateFallback(client, workItems, periodStart, periodEnd);
    }

    return NextResponse.json(pack);
  } catch (error) {
    console.error('Weekly pack generation error:', error);
    return NextResponse.json(
      { error: 'Failed to generate weekly pack' },
      { status: 500 }
    );
  }
}

async function generateWithOpenAI(
  apiKey: string,
  client: Client,
  workItems: WorkItem[],
  periodStart: string,
  periodEnd: string
): Promise<WeeklyPackContent> {
  const workSummary = workItems
    .map(w => `- ${w.title}${w.note ? `: ${w.note}` : ''} (${w.duration_minutes}min, ${w.billable ? 'billable' : 'non-billable'})`)
    .join('\n');

  const prompt = `You are a freelancer's assistant. Generate a professional weekly pack for a client.

Client: ${client.name}
Period: ${periodStart} to ${periodEnd}
Hourly Rate: ${client.hourly_rate ? `$${client.hourly_rate}/hr` : 'Not set'}

Work items completed:
${workSummary}

Generate a JSON response with exactly this structure:
{
  "timesheet_lines": [{"date": "YYYY-MM-DD", "duration_hours": number, "description": "string"}],
  "status_update": {
    "highlights": ["string array of 2-4 key accomplishments"],
    "blockers": ["string array of any blockers, empty if none"],
    "next_steps": ["string array of 2-3 planned next actions"]
  },
  "invoice": {
    "narrative": "A professional 2-3 sentence summary suitable for an invoice",
    "line_items": [{"description": "string", "hours": number, "rate": number or null, "amount": number or null}],
    "total_hours": number,
    "total_amount": number or null
  }
}

Group related work by day for timesheet. Make highlights compelling and professional. Narrative should justify the billing.`;

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'You are a professional freelancer assistant. Always respond with valid JSON.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      response_format: { type: 'json_object' },
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI API error: ${response.status}`);
  }

  const data = await response.json();
  const content = data.choices[0]?.message?.content;

  if (!content) {
    throw new Error('No content in OpenAI response');
  }

  return JSON.parse(content) as WeeklyPackContent;
}

function generateFallback(
  client: Client,
  workItems: WorkItem[],
  periodStart: string,
  periodEnd: string
): WeeklyPackContent {
  // Group items by date for timesheet
  const byDate: Record<string, WorkItem[]> = {};
  workItems.forEach(item => {
    if (!byDate[item.work_date]) {
      byDate[item.work_date] = [];
    }
    byDate[item.work_date].push(item);
  });

  const timesheet_lines = Object.entries(byDate)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, dayItems]) => ({
      date,
      duration_hours: dayItems.reduce((sum, i) => sum + i.duration_minutes, 0) / 60,
      description: dayItems.map(i => i.title).join('; '),
    }));

  const totalHours = workItems.reduce((sum, i) => sum + i.duration_minutes, 0) / 60;
  const billableHours = workItems
    .filter(i => i.billable)
    .reduce((sum, i) => sum + i.duration_minutes, 0) / 60;

  // Generate highlights from unique work item titles
  const uniqueTitles = Array.from(new Set(workItems.map(w => w.title)));
  const highlights = uniqueTitles.slice(0, 4).map(title => {
    const item = workItems.find(w => w.title === title);
    if (item?.note) {
      return `${title}: ${item.note}`;
    }
    return `Completed ${title.toLowerCase()}`;
  });

  const blockers: string[] = [];
  const next_steps = [
    'Continue ongoing development and refinement',
    'Review deliverables and gather feedback',
    'Plan next iteration of work',
  ];

  // Generate invoice line items grouped by date
  const lineItems = Object.entries(byDate).map(([, dayItems]) => {
    const hours = dayItems.reduce((sum, i) => sum + i.duration_minutes, 0) / 60;
    const descriptions = dayItems.map(i => i.title);
    return {
      description: descriptions.join(', '),
      hours: Math.round(hours * 100) / 100,
      rate: client.hourly_rate,
      amount: client.hourly_rate ? Math.round(hours * client.hourly_rate * 100) / 100 : null,
    };
  });

  const totalAmount = client.hourly_rate
    ? Math.round(billableHours * client.hourly_rate * 100) / 100
    : null;

  // Generate narrative
  const mainActivities = uniqueTitles.slice(0, 3).join(', ');
  const narrative = `During the period of ${periodStart} to ${periodEnd}, work for ${client.name} focused on ${mainActivities}. A total of ${totalHours.toFixed(1)} hours were logged, with ${billableHours.toFixed(1)} hours billable${totalAmount ? ` at the agreed rate of $${client.hourly_rate}/hour, totaling $${totalAmount.toFixed(2)}` : ''}.`;

  return {
    timesheet_lines,
    status_update: {
      highlights,
      blockers,
      next_steps,
    },
    invoice: {
      narrative,
      line_items: lineItems,
      total_hours: Math.round(totalHours * 100) / 100,
      total_amount: totalAmount,
    },
  };
}
