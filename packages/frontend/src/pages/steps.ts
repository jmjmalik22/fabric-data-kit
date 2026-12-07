export interface Counts {
  sources: number;
  models: number;
  reports: number;
}

export type StepId = 'src' | 'lake' | 'wh' | 'model' | 'rep' | 'ai';

export interface Step {
  id: StepId;
  n: string;
  w: string;
  t: string;
  d: string;
  l: [string, string, string];
  tag: (c: Counts) => string;
  e: string;
}

// The Sources, Semantic model and Reports tags take their counts from the catalogue.
export const STEPS: Step[] = [
  { id: 'src', n: 'Sources', w: 'Where data is born', t: 'Sources', d: 'The systems your business already uses every day: the shop, the warehouse, the tills, the customer list and the books. Each keeps its own records.', l: ['A ', 'fleet of trucks', ', one per system, each tipping its own colour of bricks into the lake.'], tag: (c) => `Outside Fabric: ${c.sources} systems send their data in`, e: 'One truck per system' },
  { id: 'lake', n: 'Lakehouse', w: 'Fabric · Lakehouse', t: 'Lakehouse', d: 'Every delivery is tipped in as it arrives, untouched. Nothing is thrown away, so you can always go back to the original.', l: ['The ', 'lake', ': every brick lands here, still mixed up.'], tag: () => 'In your Fabric: the raw data landing area', e: 'The lake' },
  { id: 'wh', n: 'Warehouse', w: 'Fabric · Warehouse', t: 'Warehouse', d: 'Data is cleaned, joined and put into tidy tables: one shelf for orders, one for stock, one for customers.', l: ['The ', 'sorting shed', ': same bricks, same shelf.'], tag: () => 'In your Fabric: the warehouse', e: 'Sorting shed' },
  { id: 'model', n: 'Semantic model', w: 'Power BI · Semantic models', t: 'Semantic models', d: 'A semantic model for each area of the business: sales, stock, customers, finance and more. They all plug into the same shared pieces (dates, customers, items), so a number means the same thing in every report.', l: ['A ', 'small town', ': one building per area, every road leading to the same shared square.'], tag: (c) => `In your Fabric: ${c.models} semantic models`, e: 'One per area' },
  { id: 'rep', n: 'Reports', w: 'Power BI · Report', t: 'Reports', d: 'The pages you open every week, built by following the same booklet.', l: ['The ', 'finished product', ' on the display stand.'], tag: (c) => `In your Fabric: ${c.reports} reports`, e: 'On display' },
  { id: 'ai', n: 'AI agents', w: 'Fabric · Data agent', t: 'AI agents', d: 'The same linked model also feeds AI helpers. Ask a question in plain English and the answer counts the same way the reports do.', l: ['A ', 'robot builder', ' reading the same DNA, ready to answer questions.'], tag: () => 'In your Fabric: data agents on your semantic models', e: 'Ask it a question' },
];
