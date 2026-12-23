import React from "react";
import { render, screen, act, waitFor } from "@testing-library/react";
import { DynamicLegend } from "./DynamicLegend";
import {
  interpretWidthExpression,
  interpretColorExpression
} from ".";
import { MapContext } from "contexts/MapContext";
import { AppContext, PageContext } from "contexts";

// Mock the map object and its methods
const mockMap = {
  on: jest.fn(),
  off: jest.fn(),
  getStyle: jest.fn(() => ({
    layers: [
      {
        id: "water",
        type: "fill",
        source: "mapbox",
        "source-layer": "water",
        paint: {
          "fill-color": "#00ffff",
        },
      },
    ],
  })),
};

jest.mock("maplibre-gl", () => ({
  Map: jest.fn(() => ({
    on: jest.fn(),
    off: jest.fn(),
    remove: jest.fn(),
    addLayer: jest.fn(),
    setStyle: jest.fn(),
    flyTo: jest.fn(),
  })),
}));

beforeEach(() => {
  mockMap.on.mockClear();
  mockMap.off.mockClear();
  mockMap.getStyle.mockClear();
});

describe("interpretWidthExpression", () => {
  it("interprets a simple numeric width expression", () => {
    const expression = 5;
    const result = interpretWidthExpression(expression);
    expect(result.toString()).toEqual([{ width: 5 }].toString());
  });

  it("There is a zoom in the proposals, the return value is a null array.", () => {
    const expression = ["interpolate", ["linear"], ["zoom"], 5, 1, 15, 3];
    const result = interpretWidthExpression(expression);
    expect(result).toEqual([]);
  });

  it("interprets a complex width expression with multiple stops", () => {
    const expression = ["interpolate", ["linear"], ["value"], 5, 1, 15, 3];
    const result = interpretWidthExpression(expression);
    expect(result).toHaveLength(2);
    expect(result).toEqual([
      { value: "5", width: 1 },
      { value: "15", width: 3 },
    ]);
  });

  // Add more test cases for different types of width expressions
});

describe("interpretColorExpression", () => {
  it("interprets a simple color string expression", () => {
    const expression = "#ff0000";
    const result = interpretColorExpression(expression);
    expect(result).toEqual([{ color: "#ff0000" }]);
  });

  it("interprets a complex color expression with match", () => {
    const expression = [
      "match",
      ["get", "property"],
      "value1",
      "#ff0000",
      "value2",
      "#00ff00",
      "#000000",
    ];
    const result = interpretColorExpression(expression);
    expect(result).toEqual([
      { value: "value1", color: "#ff0000" },
      { value: "value2", color: "#00ff00" },
    ]);
  });

  it("keeps the base colour as the first stop of a step expression", () => {
    const expression = [
      "step",
      ["feature-state", "value"],
      "#c1",
      20, "#c2",
      40, "#c3",
      60, "#c4",
      80, "#c5",
    ];
    const result = interpretColorExpression(expression);
    expect(result).toEqual([
      { value: 0, color: "#c1" },
      { value: "20", color: "#c2" },
      { value: "40", color: "#c3" },
      { value: "60", color: "#c4" },
      { value: "80", color: "#c5" },
    ]);
  });

  it("returns only the base stop for a step expression with no thresholds", () => {
    const result = interpretColorExpression(["step", ["feature-state", "value"], "#c1"]);
    expect(result).toEqual([{ value: 0, color: "#c1" }]);
  });

  it("still reads interpolate stops from index 3", () => {
    const expression = [
      "interpolate",
      ["linear"],
      ["feature-state", "value"],
      0, "#c1",
      1000, "#c2",
    ];
    const result = interpretColorExpression(expression);
    expect(result).toEqual([
      { value: "0", color: "#c1" },
      { value: "1,000", color: "#c2" },
    ]);
  });

  // Add more test cases for different types of color expressions
});

describe("DynamicLegend stepped styles", () => {
  const likertLabels = [
    "0-20 (Very low)",
    "20-40 (Low)",
    "40-60 (Medium)",
    "60-80 (High)",
    "80-100 (Very high)",
  ];
  const stepColour = [
    "step",
    ["feature-state", "value"],
    "#c1",
    20, "#c2",
    40, "#c3",
    60, "#c4",
    80, "#c5",
  ];

  const renderLegend = ({ colorStyle, colourExpression, withLabels = false }) => {
    const map = {
      ...mockMap,
      on: jest.fn(),
      off: jest.fn(),
      getStyle: jest.fn(() => ({
        layers: [
          {
            id: "risk-links",
            type: "line",
            metadata: { isStylable: true, colorStyle },
            paint: {
              "line-color": colourExpression,
              "line-width": 3,
              "line-opacity": ["case", ["in", ["feature-state", "value"], ["literal", [null]]], 0, 1],
            },
          },
        ],
      })),
    };

    const state = {
      filters: [],
      layers: {},
      currentZoom: 10,
      visualisations: withLabels
        ? { risk: { joinLayer: "risk-links", queryParams: { metric: { value: "risk" } } } }
        : {},
    };
    const defaultBands = withLabels
      ? [
          {
            name: "risk-page",
            metric: [
              {
                name: "risk",
                values: [0, 20, 40, 60, 80],
                colours: ["#c1", "#c2", "#c3", "#c4", "#c5"],
                labels: likertLabels,
              },
            ],
          },
        ]
      : [];
    const currentPage = {
      pageName: "risk-page",
      config: { filters: [{ containsLegendInfo: true, paramName: "metric" }] },
    };

    render(
      <MapContext.Provider value={{ state }}>
        <AppContext.Provider value={{ defaultBands }}>
          <PageContext.Provider value={currentPage}>
            <DynamicLegend map={map} />
          </PageContext.Provider>
        </AppContext.Provider>
      </MapContext.Provider>
    );

    act(() => {
      map.on.mock.calls.find((call) => call[0] === "styledata")[1]();
    });
  };

  it.each(["stepped", "likert"])(
    "shows one discrete swatch per configured label for %s layers",
    (colorStyle) => {
      renderLegend({ colorStyle, colourExpression: stepColour, withLabels: true });

      likertLabels.forEach((label) => {
        expect(screen.getByText(label)).toBeInTheDocument();
      });
    }
  );

  it.each(["stepped", "likert"])("offers no continuous bar toggle for %s layers", (colorStyle) => {
    renderLegend({ colorStyle, colourExpression: stepColour });

    expect(screen.getByText("risk-links")).toBeInTheDocument();
    expect(screen.queryByTitle("Legend options")).not.toBeInTheDocument();
  });

  it("still offers the continuous bar toggle for continuous layers", () => {
    renderLegend({
      colorStyle: "continuous",
      colourExpression: ["interpolate", ["linear"], ["feature-state", "value"], 0, "#c1", 80, "#c5"],
    });

    expect(screen.getByTitle("Legend options")).toBeInTheDocument();
  });
});

describe("DynamicLegend", () => {
  // Mocks
  const mockSetState = {
    filters: [],
    visualisations: [],
    currentZoom: [],
  };

  it("renders legend items based on the map layers paint properties", () => {
    const mockMapWithGetStyle = {
      ...mockMap,
      getStyle: jest.fn(() => ({
        layers: [
          {
            id: "water-layer",
            type: "fill",
            source: "mapbox",
            "source-layer": "water",
            metadata: {
              isStylable: true,
            },
            paint: {
              "fill-color": "#00ffff",
              "line-width": 15
            },
          },
        ],
      })),
    };

    const mockState = {
      ...mockSetState,
      visualisations: {},
      filters: [],
      layers: {},
      currentZoom: 10,
    };

    render(
      <MapContext.Provider value={{ state: mockState }}>
        <AppContext.Provider value={{ defaultBands: [] }}>
          <PageContext.Provider value={{ pageName: "test" }}>
            <DynamicLegend map={mockMapWithGetStyle} />
          </PageContext.Provider>
        </AppContext.Provider>
      </MapContext.Provider>
    );

    // Simulate the styledata event
    act(() => {
      const styleChangeHandler = mockMapWithGetStyle.on.mock.calls.find(
        (call) => call[0] === "styledata"
      )[1];
      styleChangeHandler();
    });

    // Check that the caption is displayed with the correct title.
    expect(screen.getByText("water-layer")).toBeInTheDocument();

    // Check that the legend container exists
    const legendContainer = screen.getByText("water-layer").closest("div");
    expect(legendContainer).toBeInTheDocument();
  });

  it("does not render layers with shouldShowInLegend = false", () => {
    const mockMapWithGetStyle = {
      ...mockMap,
      getStyle: jest.fn(() => ({
        layers: [
          {
            id: "network",
            type: "line",
            metadata: {
              isStylable: true,
              shouldShowInLegend: false,
            },
            paint: {
              "line-color": "#00ffff",
              "line-width": 2,
            },
          },
        ],
      })),
    };

    const mockState = {
      ...mockSetState,
      visualisations: {},
      filters: [],
      layers: {},
      currentZoom: 10,
    };

    render(
      <MapContext.Provider value={{ state: mockState }}>
        <AppContext.Provider value={{ defaultBands: [] }}>
          <PageContext.Provider value={{ pageName: "test" }}>
            <DynamicLegend map={mockMapWithGetStyle} />
          </PageContext.Provider>
        </AppContext.Provider>
      </MapContext.Provider>
    );

    act(() => {
      const styleChangeHandler = mockMapWithGetStyle.on.mock.calls.find(
        (call) => call[0] === "styledata"
      )[1];
      styleChangeHandler();
    });

    expect(screen.queryByText("network")).not.toBeInTheDocument();
  });

  it("prefers cached categorical colours over the current paint expression", () => {
    const mockMapWithGetStyle = {
      ...mockMap,
      getStyle: jest.fn(() => ({
        layers: [
          {
            id: "zones",
            type: "fill",
            metadata: {
              isStylable: true,
              colorStyle: "categorical",
              legendCacheField: "value",
            },
            paint: {
              "fill-color": [
                "match",
                ["get", "category"],
                "A",
                "#111111",
                "B",
                "#222222",
                "#333333",
              ],
            },
          },
        ],
      })),
    };

    const mockState = {
      ...mockSetState,
      visualisations: {},
      filters: [],
      layers: {},
      currentZoom: 10,
      categoricalLegendCache: {
        "value::a": {
          label: "A",
          colour: "#ff0000",
          fieldName: "value",
          schemeName: "test",
        },
        "value::b": {
          label: "B",
          colour: "#00ff00",
          fieldName: "value",
          schemeName: "test",
        },
      },
    };

    render(
      <MapContext.Provider value={{ state: mockState }}>
        <AppContext.Provider value={{ defaultBands: [] }}>
          <PageContext.Provider value={{ pageName: "test" }}>
            <DynamicLegend map={mockMapWithGetStyle} />
          </PageContext.Provider>
        </AppContext.Provider>
      </MapContext.Provider>
    );

    act(() => {
      const styleChangeHandler = mockMapWithGetStyle.on.mock.calls.find(
        (call) => call[0] === "styledata"
      )[1];
      styleChangeHandler();
    });

    const labelA = screen.getByText("A");
    const labelB = screen.getByText("B");

    expect(window.getComputedStyle(labelA.previousSibling).backgroundColor).toBe("rgb(255, 0, 0)");
    expect(window.getComputedStyle(labelB.previousSibling).backgroundColor).toBe("rgb(0, 255, 0)");
  });

  it("rebuilds categorical legend entries on page-like changes while reusing cached colours", () => {
    const mockMapWithMutableStyle = {
      ...mockMap,
      getStyle: jest.fn(),
    };

    mockMapWithMutableStyle.getStyle.mockReturnValue({
      layers: [
        {
          id: "level-crossings",
          type: "fill",
          metadata: {
            isStylable: true,
            colorStyle: "categorical",
            legendCacheField: "value",
          },
          paint: {
            "fill-color": [
              "match",
              ["get", "category"],
              "A",
              "#abcdef",
              "#333333",
            ],
          },
        },
      ],
    });

    const mockState = {
      ...mockSetState,
      visualisations: {},
      filters: [],
      layers: {},
      currentZoom: 10,
      categoricalLegendCache: {
        "value::a": {
          label: "A",
          colour: "#ff8800",
          fieldName: "value",
          schemeName: "test",
        },
      },
    };

    const { rerender } = render(
      <MapContext.Provider value={{ state: mockState }}>
        <AppContext.Provider value={{ defaultBands: [] }}>
          <PageContext.Provider value={{ pageName: "first-page" }}>
            <DynamicLegend map={mockMapWithMutableStyle} />
          </PageContext.Provider>
        </AppContext.Provider>
      </MapContext.Provider>
    );

    act(() => {
      const styleChangeHandler = mockMapWithMutableStyle.on.mock.calls.find(
        (call) => call[0] === "styledata"
      )[1];
      styleChangeHandler();
    });

    mockMapWithMutableStyle.getStyle.mockReturnValue({
      layers: [
        {
          id: "page-two-layer",
          type: "fill",
          metadata: {
            isStylable: true,
            colorStyle: "categorical",
            legendCacheField: "value",
          },
          paint: {
            "fill-color": [
              "match",
              ["get", "category"],
              "A",
              "#123456",
              "#333333",
            ],
          },
        },
      ],
    });

    rerender(
      <MapContext.Provider value={{ state: mockState }}>
        <AppContext.Provider value={{ defaultBands: [] }}>
          <PageContext.Provider value={{ pageName: "second-page" }}>
            <DynamicLegend map={mockMapWithMutableStyle} />
          </PageContext.Provider>
        </AppContext.Provider>
      </MapContext.Provider>
    );

    act(() => {
      const styleDataCalls = mockMapWithMutableStyle.on.mock.calls.filter(
        (call) => call[0] === "styledata"
      );
      const styleChangeHandler = styleDataCalls[styleDataCalls.length - 1][1];
      styleChangeHandler();
    });

    expect(screen.getByText("page-two-layer")).toBeInTheDocument();
    expect(window.getComputedStyle(screen.getByText("A").previousSibling).backgroundColor).toBe("rgb(255, 136, 0)");
  });
});

describe("OutOfBandMessage", () => {
  const LAYER_ID = "out-of-band-layer";

  // Paint with two numeric interpolation stops, giving a non-empty legend with noStyle=false.
  const INTERPOLATE_PAINT = {
    "fill-color": [
      "interpolate",
      ["linear"],
      ["feature-state", "value"],
      0,
      "#aabbcc",
      5000,
      "#ddeeff",
    ],
  };

  const makeMapWithLayer = (layerId, paint, metadata = {}) => ({
    on: jest.fn(),
    off: jest.fn(),
    getStyle: jest.fn(() => ({
      layers: [
        {
          id: layerId,
          type: "fill",
          metadata: { isStylable: true, ...metadata },
          paint,
        },
      ],
    })),
  });

  const renderWithState = (mockMap, state) =>
    render(
      <MapContext.Provider value={{ state }}>
        <AppContext.Provider value={{ defaultBands: [] }}>
          <PageContext.Provider value={{ pageName: "test" }}>
            <DynamicLegend map={mockMap} />
          </PageContext.Provider>
        </AppContext.Provider>
      </MapContext.Provider>
    );

  const triggerStyledata = (mockMap) => {
    act(() => {
      const handler = mockMap.on.mock.calls.find(
        (call) => call[0] === "styledata"
      )[1];
      handler();
    });
  };

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("renders when class_method is 'c', customBands are set, and data has out-of-band values", async () => {
    const map = makeMapWithLayer(LAYER_ID, INTERPOLATE_PAINT, {
      hideOutOfBandWarning: false,
    });
    const state = {
      filters: [],
      currentZoom: 10,
      visualisations: {
        testVis: { joinLayer: LAYER_ID, data: [{ value: 7000 }] },
      },
      layers: {
        [LAYER_ID]: { class_method: "c", customBands: [0, 5000] },
      },
    };

    renderWithState(map, state);
    triggerStyledata(map);

    await waitFor(() =>
      expect(
        screen.getByText(/some data is outside the specified bands/i)
      ).toBeInTheDocument()
    );
  });

  it("does not render when all data values are within the custom band range", () => {
    const map = makeMapWithLayer(LAYER_ID, INTERPOLATE_PAINT);
    const state = {
      filters: [],
      currentZoom: 10,
      visualisations: {
        testVis: { joinLayer: LAYER_ID, data: [{ value: 3000 }] },
      },
      layers: {
        [LAYER_ID]: { class_method: "c", customBands: [0, 5000] },
      },
    };

    renderWithState(map, state);
    triggerStyledata(map);

    expect(
      screen.queryByText(/some data is outside the specified bands/i)
    ).not.toBeInTheDocument();
  });

  it("renders when class_method is not 'c' and data has out-of-band values", async () => {
    const map = makeMapWithLayer(LAYER_ID, INTERPOLATE_PAINT, {
      hideOutOfBandWarning: false,
    });
    const state = {
      filters: [],
      currentZoom: 10,
      visualisations: {
        testVis: { joinLayer: LAYER_ID, data: [{ value: 7000 }] },
      },
      layers: {
        [LAYER_ID]: { class_method: "d" },
      },
    };

    renderWithState(map, state);
    triggerStyledata(map);

    await waitFor(() =>
      expect(
        screen.getByText(/some data is outside the specified bands/i)
      ).toBeInTheDocument()
    );
  });

  it("renders when class_method is 'c' but no customBands are set and data is out-of-band", async () => {
    const map = makeMapWithLayer(LAYER_ID, INTERPOLATE_PAINT, {
      hideOutOfBandWarning: false,
    });
    const state = {
      filters: [],
      currentZoom: 10,
      visualisations: {
        testVis: { joinLayer: LAYER_ID, data: [{ value: 7000 }] },
      },
      layers: {
        [LAYER_ID]: { class_method: "c" },
      },
    };

    renderWithState(map, state);
    triggerStyledata(map);

    await waitFor(() =>
      expect(
        screen.getByText(/some data is outside the specified bands/i)
      ).toBeInTheDocument()
    );
  });

  it("does not render by default, even with out-of-band values", async () => {
    const map = makeMapWithLayer(LAYER_ID, INTERPOLATE_PAINT);
    const state = {
      filters: [],
      currentZoom: 10,
      visualisations: {
        testVis: { joinLayer: LAYER_ID, data: [{ value: 7000 }] },
      },
      layers: {
        [LAYER_ID]: { class_method: "c", customBands: [0, 5000] },
      },
    };

    renderWithState(map, state);
    triggerStyledata(map);

    await waitFor(() => {
      expect(screen.getByText(LAYER_ID)).toBeInTheDocument();
    });
    expect(
      screen.queryByText(/some data is outside the specified bands/i)
    ).not.toBeInTheDocument();
  });
});
