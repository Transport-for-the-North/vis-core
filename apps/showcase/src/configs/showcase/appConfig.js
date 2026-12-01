const apiBase = import.meta.env.VITE_API_BASE_DOMAIN_DEV || import.meta.env.VITE_API_BASE_DOMAIN || "http://localhost:5265";
const iframeUrl = import.meta.env.VITE_SHOWCASE_IFRAME_URL || apiBase;

const createMapPageConfig = () => ({
  layers: [],
  visualisations: [],
  filters: [],
  metadataTables: [],
});

export const appConfig = {
  appName: "showcase",
  title: "vis-core Local Showcase",
  authenticationRequired: false,
  introduction:
    "<p>This showcase app runs locally and demonstrates core vis-core page types and behaviours in one place.</p><p>It is designed for development while working in the vis-core repository, with live API integration when available and automatic local fallback fixtures when it is not.</p>",
  background:
    "<p>Use this app as a sandbox to verify library changes against representative layouts: map pages, dual maps, forms, tabular data, SVG gallery rendering and embedded content.</p>",
  methodology:
    "<p>Configuration follows the same dynamic appConfig loading pattern used by existing TfN visualiser apps.</p>",
  useLegacyHomePage: false,
  homePageFragments: [
    {
      sectionTitle: "What this showcase covers",
      alignment: "left",
      content:
        "<ul><li>MapLayout and DualMapLayout shells for map lifecycle testing</li><li>TableLayout with live endpoint and fallback fixture support</li><li>DynamicForm page including coordinate preview map behaviour</li><li>SVGGalleryManager with metadata-driven filters and conditional legend/caveat rendering</li><li>IFrameEmbed page for external/internal content embedding checks</li></ul>",
    },
    {
      sectionTitle: "Data mode",
      alignment: "left",
      content:
        "<p>The app is configured for a hybrid mode:</p><ul><li>Tries live endpoints first (for example <code>/api/zones</code> and <code>/api/getgenericdataset</code>).</li><li>Falls back to local fixture data if the API is unavailable, blocked, or returns an error.</li></ul><p>This keeps development moving even when local API/auth setup is incomplete.</p>",
    },
  ],
  contactText: "For vis-core showcase feedback, contact:",
  contactEmail: "vis@transportforthenorth.com",
  footer: {
    creditsText: "© Transport for the North",
    privacyPolicyLink: "https://www.transportforthenorth.com/privacy-notice",
    cookiesLink: "https://www.transportforthenorth.com/cookies-policy",
    contactUsLink: "https://www.transportforthenorth.com/contact-us",
  },
  appPages: [
    {
      pageName: "Map shell",
      url: "/map-shell",
      type: "MapLayout",
      about: "Map layout shell for validating map lifecycle, controls and UI composition.",
      config: createMapPageConfig(),
    },
    {
      pageName: "Dual map shell",
      url: "/dual-map-shell",
      type: "DualMapLayout",
      about: "Dual map shell for side-by-side map rendering and interaction checks.",
      config: createMapPageConfig(),
    },
    {
      pageName: "Zones table",
      url: "/zones-table",
      type: "TableLayout",
      config: {
        recordsEndpoint: {
          path: "/api/zones",
          requestOptions: { skipAuth: true },
        },
        columns: [
          { accessor: "zone_type_id", header: "Zone Type", filter: true, sort: true },
          { accessor: "zone_id", header: "Zone ID", filter: true, sort: true },
          { accessor: "zone_name", header: "Zone Name", filter: true },
          { accessor: "authority", header: "Authority", filter: true },
          { accessor: "geography_source", header: "Source", filter: true },
        ],
      },
    },
    {
      pageName: "Dynamic form",
      url: "/dynamic-form",
      type: "FormPage",
      pageTitle: "Showcase dynamic form",
      pageDescription: "Example vis-core DynamicForm page including coordinate preview.",
      config: {
        showMapPreview: true,
        mapPreviewLayout: "sidebar",
        formConfig: {
          submitEndpoint: "/api/showcase/form-submission",
          fields: [
            { id: "site_name", name: "site_name", label: "Site Name", type: "text", required: true },
            { id: "site_status", name: "site_status", label: "Site Status", type: "dropdown", required: true, options: [
              { label: "Proposed", value: "proposed" },
              { label: "Committed", value: "committed" },
              { label: "Delivered", value: "delivered" },
            ] },
            { id: "site_area", name: "site_area", label: "Site Area (ha)", type: "integer" },
            { id: "site_coordinates", name: "site_coordinates", label: "Location", type: "coordinates", required: true },
            { id: "include_in_release", name: "include_in_release", label: "Include in next release", type: "checkbox" },
          ],
        },
      },
    },
    {
      pageName: "SVG gallery",
      url: "/svg-gallery",
      type: "SVGGalleryManager",
      config: {
        pageTitle: "SVG Gallery Showcase",
        pageSubtitle: "Demonstrates metadata-driven filtering, gallery cards, legends and caveats.",
        apiQuery: "/api/getgenericdataset?dataset_id=avp_data.network_schematics",
        metadataTables: [
          {
            name: "network_schematics_metadata",
            path: "/api/getgenericdataset?dataset_id=avp_data.network_schematics",
          },
        ],
        filters: [
          {
            filterName: "Network",
            paramName: "networkId",
            target: "api",
            actions: [{ action: "UPDATE_QUERY_PARAMS" }],
            type: "dropdown",
            values: {
              source: "metadataTable",
              metadataTableName: "network_schematics_metadata",
              displayColumn: "network",
              paramColumn: "network_id",
              sort: "ascending",
              where: [{ column: "id", operator: "notNull" }],
            },
            shouldFilterOthers: true,
          },
          {
            filterName: "View",
            paramName: "viewId",
            target: "api",
            actions: [{ action: "UPDATE_QUERY_PARAMS" }],
            type: "dropdown",
            values: {
              source: "metadataTable",
              metadataTableName: "network_schematics_metadata",
              displayColumn: "view",
              paramColumn: "view_id",
              sort: "ascending",
              where: [{ column: "id", operator: "notNull" }],
            },
            shouldBeFiltered: true,
          },
        ],
        legends: [
          {
            name: "Full network legend",
            filter: "Network",
            match: "=== Full Network",
            path: "https://dummyimage.com/360x120/0d0f3d/ffffff&text=Full+Network+Legend",
          },
          {
            name: "Corridor legend",
            filter: "Network",
            match: "!= Full Network",
            path: "https://dummyimage.com/360x120/00dec6/0d0f3d&text=Corridor+Legend",
          },
        ],
        caveats: [
          {
            name: "Full network caveat",
            filter: "Network",
            match: "=== Full Network",
            text: "<p>Full network views aggregate all configured corridor links for comparison.</p>",
          },
          {
            name: "Corridor caveat",
            filter: "Network",
            match: "!= Full Network",
            text: "<p>Corridor views isolate a subset of links and should be interpreted in context of the selected corridor.</p>",
          },
        ],
      },
    },
    {
      pageName: "Embedded API view",
      url: "/embedded-api-view",
      type: "IFrameEmbed",
      config: {
        url: iframeUrl,
      },
    },
    {
      pageName: "Admin demo",
      type: "AdminPage",
      config: {
        warning: "Admin page demo mode for {app}. Configure tables/endpoints per app as needed.",
      },
    },
  ],
};
