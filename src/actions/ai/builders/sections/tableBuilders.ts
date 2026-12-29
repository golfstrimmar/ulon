import type { HtmlNode } from "@/types/HtmlNode";
import type { ThemeConfig } from "../../themeTokens";
import type { SectionAiPlan } from "./sectionHelpers";

export type TableMonolithType =
  | "table-kpi-dashboard"
  | "table-data-grid"
  | "table-finance-ledger"
  | "table-pricing-matrix"
  | "table-schedule-sla";

function el(
  tag: string,
  className: string,
  style: string,
  children: Array<HtmlNode | string> = [],
  attributes: Record<string, string> = {},
): HtmlNode {
  const textParts = children.filter((c): c is string => typeof c === "string");
  const nodeParts = children.filter((c): c is HtmlNode => typeof c !== "string");
  return {
    tag,
    text: textParts.join(""),
    class: className,
    style,
    attributes,
    children: nodeParts,
  };
}

const TH_BASE =
  "text-align: left; padding: 10px 14px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--site-text-muted, #64748b); border-bottom: 1px solid var(--site-border, #e2e8f0); background: var(--site-surface-alt, #f8fafc); white-space: nowrap;";

const TD_BASE =
  "padding: 12px 14px; font-size: 13px; color: var(--site-text, #0f172a); border-bottom: 1px solid var(--site-border, #e2e8f0); vertical-align: middle;";

const WRAP_STYLE =
  "width: 100%; overflow-x: auto; border-radius: var(--site-radius, 12px); border: 1px solid var(--site-border, #e2e8f0); background: var(--site-surface, #ffffff); box-shadow: var(--site-shadow, 0 4px 20px rgba(15,23,42,0.06));";

const BTN_GHOST =
  "padding: 5px 10px; font-size: 11px; font-weight: 600; border-radius: 6px; border: 1px solid var(--site-border, #cbd5e1); background: transparent; color: var(--site-text, #0f172a); cursor: pointer; white-space: nowrap;";

const BTN_PRIMARY =
  "padding: 5px 10px; font-size: 11px; font-weight: 600; border-radius: 6px; border: 1px solid var(--site-primary, #4f46e5); background: var(--site-primary, #4f46e5); color: #ffffff; cursor: pointer; white-space: nowrap;";

const BTN_DANGER =
  "padding: 5px 10px; font-size: 11px; font-weight: 600; border-radius: 6px; border: 1px solid #fecaca; background: #fef2f2; color: #dc2626; cursor: pointer; white-space: nowrap;";

/**
 * 1. Action Grid: слева позиция (чекбокс + название), посередине опции, справа кнопки Update / Delete
 */
function buildActionGridTable(plan: SectionAiPlan): HtmlNode {
  const aiItems = (plan.items || []).slice(0, 5);
  const rows =
    aiItems.length >= 3
      ? aiItems.map((it, i) => ({
          name: it.title,
          sub: it.description || "Record configuration",
          env: it.tag || (i % 2 === 0 ? "Production" : "Staging"),
          access: it.badge || "Read / Write",
        }))
      : [
          { name: "Auth Service", sub: "OAuth2 + JWT Gateway", env: "Production", access: "Read / Write" },
          { name: "Billing Worker", sub: "Stripe Webhook Sync", env: "Production", access: "Admin Only" },
          { name: "Search Indexer", sub: "Elastic Cluster EU", env: "Staging", access: "Read Only" },
          { name: "Media CDN", sub: "S3 + CloudFront", env: "Production", access: "Read / Write" },
        ];

  const thead = el("thead", "", "", [
    el("tr", "", "", [
      el("th", "", `${TH_BASE} width: 32px;`, ["✓"]),
      el("th", "", TH_BASE, ["Item"]),
      el("th", "", TH_BASE, ["Environment"]),
      el("th", "", TH_BASE, ["Access"]),
      el("th", "", `${TH_BASE} text-align: right;`, ["Actions"]),
    ]),
  ]);

  const tbody = el(
    "tbody",
    "",
    "",
    rows.map((r) =>
      el("tr", "", "", [
        el("td", "", TD_BASE, [
          el("input", "", "width: 15px; height: 15px; accent-color: var(--site-primary, #4f46e5);", [], {
            type: "checkbox",
          }),
        ]),
        el("td", "", TD_BASE, [
          el("div", "", "font-weight: 600;", [r.name]),
          el("div", "", "font-size: 11px; color: var(--site-text-muted, #64748b);", [r.sub]),
        ]),
        el("td", "", TD_BASE, [
          el(
            "span",
            "",
            "display: inline-block; padding: 3px 8px; border-radius: 999px; font-size: 11px; font-weight: 600; background: var(--site-surface-alt, #f1f5f9);",
            [r.env],
          ),
        ]),
        el("td", "", TD_BASE, [r.access]),
        el("td", "", `${TD_BASE} text-align: right;`, [
          el("div", "", "display: inline-flex; gap: 6px; justify-content: flex-end;", [
            el("button", "", BTN_GHOST, ["Update"], { type: "button" }),
            el("button", "", BTN_DANGER, ["Delete"], { type: "button" }),
          ]),
        ]),
      ]),
    ),
  );

  return el("div", "sb-table-scroll-wrap", WRAP_STYLE, [
    el("table", "sb-data-table sb-data-table--action-grid", "width: 100%; border-collapse: collapse;", [
      thead,
      tbody,
    ]),
  ]);
}

/**
 * 2. Grouped Header + Summary Footer: двухуровневая шапка (colspan), прогресс-бары и строка итогов (tfoot)
 */
function buildGroupedSummaryTable(plan: SectionAiPlan): HtmlNode {
  const aiItems = (plan.items || []).slice(0, 4);
  const rows =
    aiItems.length >= 3
      ? aiItems.map((it, i) => ({
          name: it.title,
          q1: `${110 + i * 25}k`,
          q2: `${125 + i * 30}k`,
          pct: Math.min(96, 62 + i * 11),
          delta: `+${8 + i * 4}%`,
        }))
      : [
          { name: "SaaS Subscriptions", q1: "$124,000", q2: "$148,500", pct: 88, delta: "+19.7%" },
          { name: "Enterprise Contracts", q1: "$86,000", q2: "$94,200", pct: 74, delta: "+9.5%" },
          { name: "API & Add-ons", q1: "$31,400", q2: "$42,800", pct: 92, delta: "+36.3%" },
        ];

  const thead = el("thead", "", "", [
    el("tr", "", "", [
      el("th", "", `${TH_BASE} border-right: 1px solid var(--site-border, #e2e8f0);`, ["Segment"], {
        rowspan: "2",
      }),
      el("th", "", `${TH_BASE} text-align: center; border-right: 1px solid var(--site-border, #e2e8f0);`, ["Periods"], {
        colspan: "2",
      }),
      el("th", "", `${TH_BASE} text-align: center;`, ["Target Execution"], {
        colspan: "2",
      }),
    ]),
    el("tr", "", "", [
      el("th", "", TH_BASE, ["Q3 Actual"]),
      el("th", "", `${TH_BASE} border-right: 1px solid var(--site-border, #e2e8f0);`, ["Q4 Plan"]),
      el("th", "", TH_BASE, ["Progress"]),
      el("th", "", TH_BASE, ["Growth"]),
    ]),
  ]);

  const tbody = el(
    "tbody",
    "",
    "",
    rows.map((r) =>
      el("tr", "", "", [
        el("td", "", `${TD_BASE} font-weight: 600; border-right: 1px solid var(--site-border, #e2e8f0);`, [r.name]),
        el("td", "", TD_BASE, [r.q1]),
        el("td", "", `${TD_BASE} border-right: 1px solid var(--site-border, #e2e8f0);`, [r.q2]),
        el("td", "", TD_BASE, [
          el("div", "", "display: flex; align-items: center; gap: 8px; min-width: 110px;", [
            el("div", "", "flex: 1; height: 6px; border-radius: 999px; background: var(--site-surface-alt, #e2e8f0); overflow: hidden;", [
              el("div", "", `width: ${r.pct}%; height: 100%; background: var(--site-primary, #4f46e5);`),
            ]),
            el("span", "", "font-size: 11px; font-weight: 600;", [`${r.pct}%`]),
          ]),
        ]),
        el("td", "", `${TD_BASE} font-weight: 600; color: #16a34a;`, [r.delta]),
      ]),
    ),
  );

  const tfoot = el("tfoot", "", "", [
    el("tr", "", "background: var(--site-surface-alt, #f8fafc); font-weight: 700;", [
      el("td", "", `${TD_BASE} border-bottom: none; border-right: 1px solid var(--site-border, #e2e8f0);`, ["TOTAL"]),
      el("td", "", `${TD_BASE} border-bottom: none;`, ["$241,400"]),
      el("td", "", `${TD_BASE} border-bottom: none; border-right: 1px solid var(--site-border, #e2e8f0);`, ["$285,500"]),
      el("td", "", `${TD_BASE} border-bottom: none;`, ["84.6%"]),
      el("td", "", `${TD_BASE} border-bottom: none; color: #16a34a;`, ["+18.2%"]),
    ]),
  ]);

  return el("div", "sb-table-scroll-wrap", WRAP_STYLE, [
    el("table", "sb-data-table sb-data-table--grouped-summary", "width: 100%; border-collapse: collapse;", [
      thead,
      tbody,
      tfoot,
    ]),
  ]);
}

/**
 * 3. Master-Detail (подстроки): под одной основной позицией идут несколько вложенных строк-опций с отступом
 */
function buildMasterDetailTable(plan: SectionAiPlan): HtmlNode {
  const aiItems = (plan.items || []).slice(0, 3);
  const groups =
    aiItems.length >= 2
      ? aiItems.map((it, i) => ({
          parent: it.title,
          code: `ORD-${410 + i}`,
          total: it.badge || `$${(1800 + i * 650).toLocaleString("en-US")}`,
          subs: [
            { label: "Core Module + License", qty: "1 unit", price: "$1,200" },
            { label: "API Integration Pack", qty: "2 nodes", price: "$600" },
          ],
        }))
      : [
          {
            parent: "Order #ORD-412 — Cloud Platform",
            code: "Enterprise",
            total: "$3,400",
            subs: [
              { label: "Dedicated EU-Central Cluster", qty: "2 nodes", price: "$2,200" },
              { label: "S3 Automated Backups", qty: "5 TB", price: "$750" },
              { label: "24/7 SLA Support", qty: "1 mo", price: "$450" },
            ],
          },
          {
            parent: "Order #ORD-413 — Analytics Suite",
            code: "Team 15 seats",
            total: "$1,650",
            subs: [
              { label: "BI Connectors & Reports", qty: "15 seats", price: "$1,150" },
              { label: "BigQuery Event Stream", qty: "1 pipe", price: "$500" },
            ],
          },
        ];

  const thead = el("thead", "", "", [
    el("tr", "", "", [
      el("th", "", TH_BASE, ["Item / Breakdown"]),
      el("th", "", TH_BASE, ["Volume"]),
      el("th", "", TH_BASE, ["Amount"]),
      el("th", "", `${TH_BASE} text-align: right;`, ["Manage"]),
    ]),
  ]);

  const bodyRows: HtmlNode[] = [];
  for (const g of groups) {
    bodyRows.push(
      el("tr", "", "background: var(--site-surface-alt, #f8fafc);", [
        el("td", "", `${TD_BASE} font-weight: 700;`, [
          el("span", "", "", [g.parent]),
          el("span", "", "margin-left: 8px; font-size: 11px; font-weight: 500; color: var(--site-text-muted, #64748b);", [
            g.code,
          ]),
        ]),
        el("td", "", `${TD_BASE} font-size: 12px; color: var(--site-text-muted, #64748b);`, [
          `${g.subs.length} items`,
        ]),
        el("td", "", `${TD_BASE} font-weight: 700;`, [g.total]),
        el("td", "", `${TD_BASE} text-align: right;`, [
          el("button", "", BTN_PRIMARY, ["Pay"], { type: "button" }),
        ]),
      ]),
    );
    for (const sub of g.subs) {
      bodyRows.push(
        el("tr", "", "", [
          el("td", "", `${TD_BASE} padding-left: 30px; font-size: 12px; color: var(--site-text-muted, #475569);`, [
            `└ ${sub.label}`,
          ]),
          el("td", "", `${TD_BASE} font-size: 12px;`, [sub.qty]),
          el("td", "", `${TD_BASE} font-size: 12px;`, [sub.price]),
          el("td", "", `${TD_BASE} text-align: right;`, [
            el("button", "", BTN_GHOST, ["Remove"], { type: "button" }),
          ]),
        ]),
      );
    }
  }

  return el("div", "sb-table-scroll-wrap", WRAP_STYLE, [
    el("table", "sb-data-table sb-data-table--master-detail", "width: 100%; border-collapse: collapse;", [
      thead,
      el("tbody", "", "", bodyRows),
    ]),
  ]);
}

/**
 * 4. Sticky Key Column Matrix: слева фиксированная колонка параметров, справа варианты с кнопками выбора внизу
 */
function buildStickyMatrixTable(_plan: SectionAiPlan): HtmlNode {
  const stickyTh = `${TH_BASE} position: sticky; left: 0; z-index: 2; border-right: 1px solid var(--site-border, #e2e8f0);`;
  const stickyTd = `${TD_BASE} position: sticky; left: 0; z-index: 1; background: var(--site-surface, #ffffff); font-weight: 600; border-right: 1px solid var(--site-border, #e2e8f0); white-space: nowrap;`;

  const thead = el("thead", "", "", [
    el("tr", "", "", [
      el("th", "", stickyTh, ["Parameter / Module"]),
      el("th", "", `${TH_BASE} text-align: center;`, ["Base Node"]),
      el("th", "", `${TH_BASE} text-align: center; color: var(--site-primary, #4f46e5);`, ["Pro Cluster"]),
      el("th", "", `${TH_BASE} text-align: center;`, ["Dedicated"]),
    ]),
  ]);

  const specs = [
    ["CPU / Cores", "4 vCPU", "16 vCPU", "64 vCPU"],
    ["Memory RAM", "8 GB", "32 GB", "128 GB"],
    ["NVMe Storage", "120 GB", "500 GB", "2 TB RAID"],
    ["Private VPC", "—", "✓", "✓"],
    ["Auto Backups", "Daily", "Hourly", "Continuous"],
  ];

  const tbody = el("tbody", "", "", [
    ...specs.map((row) =>
      el("tr", "", "", [
        el("td", "", stickyTd, [row[0]]),
        el("td", "", `${TD_BASE} text-align: center;`, [row[1]]),
        el("td", "", `${TD_BASE} text-align: center; font-weight: 600;`, [row[2]]),
        el("td", "", `${TD_BASE} text-align: center;`, [row[3]]),
      ]),
    ),
    el("tr", "", "background: var(--site-surface-alt, #f8fafc);", [
      el("td", "", `${stickyTd} background: var(--site-surface-alt, #f8fafc); border-bottom: none;`, ["Action"]),
      el("td", "", `${TD_BASE} text-align: center; border-bottom: none;`, [
        el("button", "", BTN_GHOST, ["Select"], { type: "button" }),
      ]),
      el("td", "", `${TD_BASE} text-align: center; border-bottom: none;`, [
        el("button", "", BTN_PRIMARY, ["Deploy"], { type: "button" }),
      ]),
      el("td", "", `${TD_BASE} text-align: center; border-bottom: none;`, [
        el("button", "", BTN_GHOST, ["Request"], { type: "button" }),
      ]),
    ]),
  ]);

  return el("div", "sb-table-scroll-wrap", WRAP_STYLE, [
    el("table", "sb-data-table sb-data-table--sticky-matrix", "width: 100%; border-collapse: collapse;", [
      thead,
      tbody,
    ]),
  ]);
}

/**
 * 5. Rowspan Grouped Table: слева одна позиция объединяет 2-3 строки опций/окружений (rowspan), справа кнопки на каждую строку
 */
function buildRowspanGroupedTable(plan: SectionAiPlan): HtmlNode {
  const aiItems = (plan.items || []).slice(0, 2);
  const clusters =
    aiItems.length >= 2
      ? aiItems.map((it) => ({
          service: it.title,
          nodes: [
            { env: "Primary (EU-1)", latency: "14 ms", state: "Online" },
            { env: "Replica (EU-2)", latency: "21 ms", state: "Online" },
          ],
        }))
      : [
          {
            service: "API Gateway",
            nodes: [
              { env: "EU-West (Primary)", latency: "14 ms", state: "Online" },
              { env: "US-East (Mirror)", latency: "48 ms", state: "Online" },
              { env: "AP-South (Edge)", latency: "82 ms", state: "Standby" },
            ],
          },
          {
            service: "PostgreSQL Pool",
            nodes: [
              { env: "Master Node", latency: "6 ms", state: "Online" },
              { env: "Read Replica", latency: "11 ms", state: "Syncing" },
            ],
          },
        ];

  const thead = el("thead", "", "", [
    el("tr", "", "", [
      el("th", "", `${TH_BASE} border-right: 1px solid var(--site-border, #e2e8f0);`, ["Service (Group)"]),
      el("th", "", TH_BASE, ["Node / Environment"]),
      el("th", "", TH_BASE, ["Latency"]),
      el("th", "", TH_BASE, ["Status"]),
      el("th", "", `${TH_BASE} text-align: right;`, ["Command"]),
    ]),
  ]);

  const rows: HtmlNode[] = [];
  for (const cluster of clusters) {
    cluster.nodes.forEach((node, idx) => {
      const cells: HtmlNode[] = [];
      if (idx === 0) {
        cells.push(
          el(
            "td",
            "",
            `${TD_BASE} font-weight: 700; border-right: 1px solid var(--site-border, #e2e8f0); background: var(--site-surface-alt, #f8fafc);`,
            [cluster.service],
            { rowspan: String(cluster.nodes.length) },
          ),
        );
      }
      cells.push(
        el("td", "", TD_BASE, [node.env]),
        el("td", "", `${TD_BASE} font-family: monospace;`, [node.latency]),
        el("td", "", TD_BASE, [
          el(
            "span",
            "",
            "padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 600; background: var(--site-surface-alt, #f1f5f9);",
            [node.state],
          ),
        ]),
        el("td", "", `${TD_BASE} text-align: right;`, [
          el("div", "", "display: inline-flex; gap: 6px;", [
            el("button", "", BTN_GHOST, ["Restart"], { type: "button" }),
            el("button", "", BTN_GHOST, ["Logs"], { type: "button" }),
          ]),
        ]),
      );
      rows.push(el("tr", "", "", cells));
    });
  }

  return el("div", "sb-table-scroll-wrap", WRAP_STYLE, [
    el("table", "sb-data-table sb-data-table--rowspan-group", "width: 100%; border-collapse: collapse;", [
      thead,
      el("tbody", "", "", rows),
    ]),
  ]);
}

export function buildDashboardTableContent(
  type: TableMonolithType,
  plan: SectionAiPlan,
  _theme: ThemeConfig,
): { node: HtmlNode; scripts: HtmlNode[] } {
  switch (type) {
    case "table-data-grid":
      return { node: buildActionGridTable(plan), scripts: [] };
    case "table-kpi-dashboard":
      return { node: buildGroupedSummaryTable(plan), scripts: [] };
    case "table-finance-ledger":
      return { node: buildMasterDetailTable(plan), scripts: [] };
    case "table-pricing-matrix":
      return { node: buildStickyMatrixTable(plan), scripts: [] };
    case "table-schedule-sla":
      return { node: buildRowspanGroupedTable(plan), scripts: [] };
  }
}
