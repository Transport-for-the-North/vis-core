export const fallbackSwagger = {
  openapi: "3.0.1",
  info: {
    title: "vis-core Showcase Fallback API",
    version: "v1",
  },
  paths: {
    "/api/zones": {
      get: {
        parameters: [],
        responses: {
          200: { description: "OK" },
        },
      },
    },
    "/api/getgenericdataset": {
      get: {
        parameters: [
          { name: "dataset_id", in: "query", required: false, schema: { type: "string" } },
          { name: "networkId", in: "query", required: false, schema: { type: "string" } },
          { name: "viewId", in: "query", required: false, schema: { type: "string" } },
        ],
        responses: {
          200: { description: "OK" },
        },
      },
    },
  },
};

export const fallbackZones = [
  {
    zone_id: 1001,
    zone_type_id: 1,
    zone_name: "Leeds Central",
    authority: "Leeds",
    geography_source: "Fallback Fixture",
  },
  {
    zone_id: 1002,
    zone_type_id: 1,
    zone_name: "Manchester Piccadilly",
    authority: "Manchester",
    geography_source: "Fallback Fixture",
  },
  {
    zone_id: 1003,
    zone_type_id: 2,
    zone_name: "Liverpool Lime Street",
    authority: "Liverpool",
    geography_source: "Fallback Fixture",
  },
];

export const fallbackNetworkSchematics = [
  {
    id: 1,
    network_id: "full",
    view_id: "baseline",
    network: "Full Network",
    view: "Baseline",
    svg_text: "<svg xmlns='http://www.w3.org/2000/svg' width='800' height='460'><rect width='800' height='460' fill='#f8fafc'/><text x='400' y='54' text-anchor='middle' font-size='24' font-family='Arial' fill='#0d0f3d'>Full Network - Baseline</text><line x1='120' y1='170' x2='680' y2='170' stroke='#0d0f3d' stroke-width='8'/><line x1='120' y1='260' x2='680' y2='260' stroke='#00dec6' stroke-width='8'/><circle cx='220' cy='170' r='15' fill='#0d0f3d'/><circle cx='420' cy='170' r='15' fill='#0d0f3d'/><circle cx='620' cy='170' r='15' fill='#0d0f3d'/><circle cx='320' cy='260' r='15' fill='#00dec6'/><circle cx='520' cy='260' r='15' fill='#00dec6'/><text x='220' y='205' text-anchor='middle' font-size='14' font-family='Arial' fill='#374151'>Node A</text><text x='420' y='205' text-anchor='middle' font-size='14' font-family='Arial' fill='#374151'>Node B</text><text x='620' y='205' text-anchor='middle' font-size='14' font-family='Arial' fill='#374151'>Node C</text></svg>",
  },
  {
    id: 2,
    network_id: "full",
    view_id: "improved",
    network: "Full Network",
    view: "Improved",
    svg_text: "<svg xmlns='http://www.w3.org/2000/svg' width='800' height='460'><rect width='800' height='460' fill='#f8fafc'/><text x='400' y='54' text-anchor='middle' font-size='24' font-family='Arial' fill='#0d0f3d'>Full Network - Improved</text><line x1='120' y1='170' x2='680' y2='170' stroke='#00dec6' stroke-width='10'/><line x1='120' y1='260' x2='680' y2='260' stroke='#0d0f3d' stroke-width='8' stroke-dasharray='12 8'/><circle cx='220' cy='170' r='15' fill='#00dec6'/><circle cx='420' cy='170' r='15' fill='#00dec6'/><circle cx='620' cy='170' r='15' fill='#00dec6'/><text x='400' y='326' text-anchor='middle' font-size='16' font-family='Arial' fill='#374151'>Capacity and frequency uplift view</text></svg>",
  },
  {
    id: 3,
    network_id: "corridor",
    view_id: "north",
    network: "Corridor Network",
    view: "Northern Corridor",
    svg_text: "<svg xmlns='http://www.w3.org/2000/svg' width='800' height='460'><rect width='800' height='460' fill='#f8fafc'/><text x='400' y='54' text-anchor='middle' font-size='24' font-family='Arial' fill='#0d0f3d'>Corridor Network - Northern Corridor</text><path d='M120 300 L300 220 L460 240 L680 120' stroke='#0d0f3d' stroke-width='9' fill='none'/><circle cx='120' cy='300' r='14' fill='#0d0f3d'/><circle cx='300' cy='220' r='14' fill='#0d0f3d'/><circle cx='460' cy='240' r='14' fill='#0d0f3d'/><circle cx='680' cy='120' r='14' fill='#0d0f3d'/><text x='400' y='348' text-anchor='middle' font-size='16' font-family='Arial' fill='#374151'>Example schematic rendered via SVGGalleryManager fallback data</text></svg>",
  },
];
