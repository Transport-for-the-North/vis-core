import { act, render, screen, waitFor } from "@testing-library/react";
import DualMaps from "./DualMaps";
import { MapContext } from "contexts/MapContext";
import { FilterContext } from "contexts/FilterContext";
import { useDualMaps } from "hooks/useDualMaps";
import { recordSliderOpacity } from "utils/map";
import { ThemeProvider } from "styled-components";

import { registerInitialBaseSources } from "../../map/baseSources";

/**
 * Mocked map controls to prevent undefined errors when the component
 * attempts to enable or disable touch/scroll interactions.
 */
const mockMapControls = {
  dragPan: { enable: jest.fn(), disable: jest.fn() },
  touchZoomRotate: { enable: jest.fn(), disableRotation: jest.fn() },
  scrollZoom: { enable: jest.fn(), disable: jest.fn() },
  doubleClickZoom: { disable: jest.fn() },
  boxZoom: { disable: jest.fn() },
  keyboard: { disable: jest.fn() },
};

jest.mock("./VisualisationManager", () => ({
  VisualisationManager: ({ visualisationConfigs, map, left }) => (
    <span>VisualisationManager: {left ? "left" : "right"}</span>
  ),
}));
jest.mock("./Layer", () => ({
  Layer: ({ layer }) => <span>Layer: {JSON.stringify(layer)}</span>,
}));
jest.mock("Components/DynamicLegend/DynamicLegend", () => ({
  DynamicLegend: ({ map }) => <span>Dynamic Legend: {map?.type || "unknown"}</span>,
}));
jest.mock("hooks/useDualMaps", () => ({
  useDualMaps: jest.fn(),
}));
jest.mock("maplibre-gl", () => {
  class MockPopup {
    constructor() {
      this.setLngLat = jest.fn().mockReturnValue(this);
      this.setHTML = jest.fn().mockReturnValue(this);
      this.addTo = jest.fn().mockReturnValue(this);
      this.remove = jest.fn();
    }
  }
  return {
    Map: jest.fn(() => ({
      on: jest.fn(),
      off: jest.fn(),
      remove: jest.fn(),
      addLayer: jest.fn(),
      setStyle: jest.fn(),
      flyTo: jest.fn(),
    })),
    Popup: MockPopup,
  };
});
jest.mock("services", () => ({
  ...jest.requireActual("services"),
  api: {
    baseService: {
      get: jest.fn(),
    },
  },
}));
import { api } from "services";
let mockMapContext = {
  state: {
    mapStyle: "default",
    mapCentre: [0, 0],
    mapZoom: 10,
    layers: { first: "first", second: "second" },
    visualisations: {
      climate: {
        id: "climate",
        name: "Climate Visualisation",
        legend: ["Low", "Medium", "High"],
        data: [],
        customFormattingFunctions: jest.fn(),
        htmlFragment: "<p>ImAHtmlFragment</p>",
        metadata: {
          source: "NASA",
          updated: "2025-08-27",
        },
      },
      biodiversity: {
        id: "biodiversity",
        name: "Biodiversity Visualisation",
        legend: ["Rare", "Common"],
        data: [],
        customFormattingFunctions: jest.fn(),
        metadata: {
          source: "UNEP",
          updated: "2025-08-20",
        },
      },
    },
    leftVisualisations: {
      data: {
        data: ["dataLeft"],
      },
    },
    rightVisualisations: {
      data: {
        data: ["dataRight"],
      },
    },
    metadataTables: {},
    metadataFilters: [],
    filters: [],
    map: null,
    isMapReady: false,
    isLoading: false,
    pageIsReady: true,
    selectionMode: null,
    selectionLayer: null,
    selectedFeatures: [],
    isFeatureSelectActive: false,
    visualisedFeatureIds: null,
    currentZoom: 10,
    colorSchemesByLayer: {
      id: {
        colors: ["#FF0000", "#00FF00", "#0000FF"],
        classification: "quantile",
        legend: ["Low", "Medium", "High"],
      },
    },
  },
  dispatch: jest.fn(),
};
let mockFilterContext = {
  state: {
    dropdown: "dropdown",
    slider: "slider",
    toggle: "toggle",
    checkbox: "checkbox",
    mapFeatureSelect: "mapFeatureSelect",
    mapFeatureSelectWithControls: "mapFeatureSelectWithControls",
    mapFeatureSelectAndPan: "mapFeatureSelectAndPan",
  },
  dispatch: jest.fn(),
};

let theme = {
  mq: {
    mobile: "mobile",
  },
};

let props = {
  extraCopyrightText: "ImAnExtraCopyrightText",
};

const on = jest.fn();
const off = jest.fn();
const getCanvas = jest.fn();
const getLayer = jest.fn(true);
beforeEach(() => {
  useDualMaps.mockReturnValue({
    leftMap: {
      off: off,
      on: on,
      getCanvas: getCanvas,
      getLayer: getLayer,
      type: "left",
      ...mockMapControls,
    },
    rightMap: { off: off, on: on, getLayer: getLayer, type: "right", ...mockMapControls },
    isMapStyleLoaded: "isMapStyleLoaded",
    isMapLoaded: "isMapLoaded",
    isMapReady: "isMapReady"
  });
  global.ResizeObserver = jest.fn().mockImplementation(() => ({
    observe: jest.fn().mockReturnValue(true),
    disconnect: jest.fn()
  }));
  window.matchMedia = jest.fn().mockImplementation(() => ({
    addEventListener: jest.fn(),
    removeEventListener: jest.fn()
  }))
});
describe("DualMaps component test", () => {
  it("Check the render with a classic use", () => {
    render(
      <ThemeProvider theme={theme}>
        <FilterContext.Provider value={mockFilterContext}>
          <MapContext.Provider value={mockMapContext}>
            <DualMaps {...props} />
          </MapContext.Provider>
        </FilterContext.Provider>
      </ThemeProvider>
    );
    // Check if there are 2 Layer with "first" and 2 Layer with "second"
    const layersFirst = screen.getAllByText(/first/);
    expect(layersFirst.length).toBe(2);
    const layersSecond = screen.getAllByText(/first/);
    expect(layersSecond.length).toBe(2);
    // Check if there are a VisualisationManager right and left
    expect(screen.getByText(/VisualisationManager: right/)).toBeInTheDocument();
    expect(screen.getByText(/VisualisationManager: left/)).toBeInTheDocument();
    // Check if the DynamicLegend is displayed
    expect(screen.getByText(/Dynamic Legend: right/)).toBeInTheDocument();
  });
  it("does not render MapStyleToggle by default", () => {
    render(
      <ThemeProvider theme={theme}>
        <FilterContext.Provider value={mockFilterContext}>
          <MapContext.Provider value={mockMapContext}>
            <DualMaps {...props} />
          </MapContext.Provider>
        </FilterContext.Provider>
      </ThemeProvider>
    );
    expect(screen.queryByTestId("map-style-toggle-btn")).not.toBeInTheDocument();
  });
  it("Display the left map on the DynamicLegend component", () => {
    mockMapContext = {
      ...mockMapContext,
      state: {
        ...mockMapContext.state,
        leftVisualisations: {
          data: {
            data: ["dataLeft"],
          },
        },
        rightVisualisations: {
          data: {
            data: [
              /* Empty */
            ],
          },
        },
      },
    };
    render(
      <ThemeProvider theme={theme}>
        <FilterContext.Provider value={mockFilterContext}>
          <MapContext.Provider value={mockMapContext}>
            <DualMaps {...props} />
          </MapContext.Provider>
        </FilterContext.Provider>
      </ThemeProvider>
    );
    expect(screen.getByText(/Dynamic Legend: left/)).toBeInTheDocument();
  });
});

describe("DualMaps style toggle transform", () => {
  it("applies style changes to both maps without idle listeners and preserves application layers", () => {
    const leftSetStyle = jest.fn();
    const rightSetStyle = jest.fn();
    const leftOnce = jest.fn();
    const rightOnce = jest.fn();
    const leftOff = jest.fn();
    const rightOff = jest.fn();
    const leftMap = {
      off: leftOff,
      on: jest.fn(),
      once: leftOnce,
      setStyle: leftSetStyle,
      getCanvas,
      getLayer,
      resize: jest.fn(),
      triggerRepaint: jest.fn(),
      type: "left",
      ...mockMapControls,
    };
    const rightMap = {
      off: rightOff,
      on: jest.fn(),
      once: rightOnce,
      setStyle: rightSetStyle,
      getLayer,
      resize: jest.fn(),
      triggerRepaint: jest.fn(),
      type: "right",
      ...mockMapControls,
    };

    useDualMaps.mockReturnValue({
      leftMap,
      rightMap,
      maps: { left: leftMap, right: rightMap },
      isMapStyleLoaded: true,
      isMapLoaded: true,
      isMapReady: true,
      knownBaseSourceIds: { current: new Set(["oldBase"]) },
    });

    const initialContext = {
      ...mockMapContext,
      state: {
        ...mockMapContext.state,
        baseMapId: "positron",
      },
    };

    const { rerender, unmount } = render(
      <ThemeProvider theme={theme}>
        <FilterContext.Provider value={mockFilterContext}>
          <MapContext.Provider value={initialContext}>
            <DualMaps {...props} />
          </MapContext.Provider>
        </FilterContext.Provider>
      </ThemeProvider>
    );

    expect(leftSetStyle).not.toHaveBeenCalled();
    expect(rightSetStyle).not.toHaveBeenCalled();

    registerInitialBaseSources(leftMap, new Set(["oldBase"]));
    registerInitialBaseSources(rightMap, new Set(["oldBase"]));

    const nextContext = {
      ...mockMapContext,
      state: {
        ...mockMapContext.state,
        baseMapId: "darkMatter",
      },
    };

    rerender(
      <ThemeProvider theme={theme}>
        <FilterContext.Provider value={mockFilterContext}>
          <MapContext.Provider value={nextContext}>
            <DualMaps {...props} />
          </MapContext.Provider>
        </FilterContext.Provider>
      </ThemeProvider>
    );

    expect(leftSetStyle).toHaveBeenCalledWith(
      "https://tiles.openfreemap.org/styles/dark",
      expect.objectContaining({ transformStyle: expect.any(Function) })
    );
    expect(rightSetStyle).toHaveBeenCalledWith(
      "https://tiles.openfreemap.org/styles/dark",
      expect.objectContaining({ transformStyle: expect.any(Function) })
    );
    expect(leftOnce).toHaveBeenCalledWith("style.load", expect.any(Function));
    expect(rightOnce).toHaveBeenCalledWith("style.load", expect.any(Function));
    expect(leftOnce).not.toHaveBeenCalledWith("idle", expect.any(Function));
    expect(rightOnce).not.toHaveBeenCalledWith("idle", expect.any(Function));

    const { transformStyle } = leftSetStyle.mock.calls[0][1];
    const incomingLayout = { "text-size": ["interpolate", ["linear"], ["zoom"], 5, 10, 10, 14] };
    const transformed = transformStyle(
      {
        sources: {
          oldBase: { type: "vector" },
          app: { type: "geojson" },
        },
        layers: [
          { id: "place_town", type: "symbol", source: "oldBase" },
          { id: "place_markers", type: "symbol", source: "app" },
        ],
      },
      {
        sources: {
          newBase: { type: "vector" },
        },
        layers: [
          { id: "background", type: "background" },
          { id: "place_town", type: "symbol", source: "newBase", layout: incomingLayout },
        ],
      }
    );

    expect(transformed.sources.oldBase).toBeUndefined();
    expect(transformed.sources.app).toEqual({ type: "geojson" });
    expect(transformed.layers.map((layer) => layer.id)).toEqual([
      "background",
      "place_markers",
      "place_town",
    ]);
    expect(transformed.layers.find((layer) => layer.id === "place_town").layout["text-font"]).toEqual(["Noto Sans Bold"]);

    unmount();

    expect(leftOff).toHaveBeenCalledWith("style.load", expect.any(Function));
    expect(rightOff).toHaveBeenCalledWith("style.load", expect.any(Function));
  });
});

describe("Test with shouldHaveTooltipOnHover, shouldHaveTooltipOnClick, hoverNulls = true", () => {
  beforeEach(() => {
    mockMapContext = {
      ...mockMapContext,
      state: {
        ...mockMapContext.state,
        layers: {
          first: {
            shouldHaveTooltipOnHover: true,
            shouldHaveTooltipOnClick: true,
            hoverNulls: true,
          },
          layer1: {
            shouldHaveTooltipOnHover: true,
            shouldHaveTooltipOnClick: true,
            hoverNulls: true,
          },
        },
      },
    };
  });
  it("Tried to throw the handleMapHover function", () => {
    const { unmount } = render(
      <ThemeProvider theme={theme}>
        <FilterContext.Provider value={mockFilterContext}>
          <MapContext.Provider value={mockMapContext}>
            <DualMaps {...props} />
          </MapContext.Provider>
        </FilterContext.Provider>
      </ThemeProvider>
    );
    // On function to have been called
    expect(on).toHaveBeenCalledWith("mousemove", expect.any(Function));
    expect(on).toHaveBeenCalledWith(
      "mouseleave",
      "first",
      expect.any(Function)
    );
    expect(on).toHaveBeenCalledWith(
      "mouseenter",
      "first",
      expect.any(Function)
    );
    // off functions to be throw when the render is unmount
    unmount();
    // Off function to have been called
    expect(off).toHaveBeenCalledWith("click", expect.any(Function));
    expect(off).toHaveBeenCalledWith("mousemove", expect.any(Function));
    expect(off).toHaveBeenCalledWith("zoomend", undefined);
  });

  it("should handle hover events on the map", () => {
    const mockFeatures = [
      {
        id: 1,
        layer: { id: "layer1", source: "source1" },
        properties: { name: "Test Feature" },
        state: { value: 100 },
      },
    ];
    const mockLeftMap = {
      on: jest.fn(),
      off: jest.fn(),
      project: jest.fn().mockReturnValue({ x: 100, y: 100 }),
      queryRenderedFeatures: jest.fn().mockReturnValue(mockFeatures),
      setFeatureState: jest.fn(),
      getLayer: jest.fn().mockReturnValue(true),
      ...mockMapControls,
    };
    useDualMaps.mockReturnValue({
      leftMap: mockLeftMap,
      rightMap: { ...mockLeftMap },
      isMapReady: true,
    });

    render(
      <ThemeProvider theme={theme}>
        <FilterContext.Provider value={mockFilterContext}>
          <MapContext.Provider value={mockMapContext}>
            <DualMaps {...props} />
          </MapContext.Provider>
        </FilterContext.Provider>
      </ThemeProvider>
    );
    const mousemoveCall = mockLeftMap.on.mock.calls.find(
      (call) => call[0] === "mousemove"
    );
    const handleMapHoverCallback = mousemoveCall[1];
    // Simulate a hover event
    const mockEvent = {
      point: { x: 150, y: 150 },
      lngLat: { lng: -0.1, lat: 51.5 },
    };
    // Call the callback
    handleMapHoverCallback(mockEvent);
    // Check the effects
    expect(mockLeftMap.queryRenderedFeatures).toHaveBeenCalled();
    expect(mockLeftMap.setFeatureState).toHaveBeenCalled();
  });

  describe("hidden layers", () => {
    const mockFeatures = [
      {
        id: 1,
        layer: { id: "layer1", source: "source1" },
        properties: { name: "Test Feature" },
        state: { value: 100 },
      },
    ];
    const makeMap = (visibility) => ({
      on: jest.fn(),
      off: jest.fn(),
      project: jest.fn().mockReturnValue({ x: 100, y: 100 }),
      queryRenderedFeatures: jest.fn().mockReturnValue(mockFeatures),
      setFeatureState: jest.fn(),
      getLayer: jest.fn().mockReturnValue(true),
      getLayoutProperty: jest.fn((layerId) => visibility[layerId] ?? "visible"),
      ...mockMapControls,
    });
    const hoverOver = (leftMap) => {
      render(
        <ThemeProvider theme={theme}>
          <FilterContext.Provider value={mockFilterContext}>
            <MapContext.Provider value={mockMapContext}>
              <DualMaps {...props} />
            </MapContext.Provider>
          </FilterContext.Provider>
        </ThemeProvider>
      );
      const mousemoveCall = leftMap.on.mock.calls.find((call) => call[0] === "mousemove");
      mousemoveCall[1]({ point: { x: 150, y: 150 }, lngLat: { lng: -0.1, lat: 51.5 } });
    };

    it("does not query a hidden layer on either map", () => {
      const leftMap = makeMap({ layer1: "none" });
      const rightMap = makeMap({ layer1: "none" });
      useDualMaps.mockReturnValue({ leftMap, rightMap, isMapReady: true });

      hoverOver(leftMap);

      [leftMap, rightMap].forEach((map) => {
        expect(map.queryRenderedFeatures).toHaveBeenCalledWith(expect.anything(), {
          layers: ["first"],
        });
      });
    });

    it("produces no hover effect on either map when every hoverable layer is hidden", () => {
      const hidden = { first: "none", layer1: "none" };
      const leftMap = makeMap(hidden);
      const rightMap = makeMap(hidden);
      useDualMaps.mockReturnValue({ leftMap, rightMap, isMapReady: true });

      hoverOver(leftMap);

      [leftMap, rightMap].forEach((map) => {
        expect(map.queryRenderedFeatures).not.toHaveBeenCalled();
        expect(map.setFeatureState).not.toHaveBeenCalledWith(expect.anything(), { hover: true });
      });
    });
  });

  describe("invisible no-data features", () => {
    const NULL_GATED_OPACITY = ["case", ["==", ["feature-state", "value"], null], 0, 0.65];
    const makeMap = (features) => ({
      on: jest.fn(),
      off: jest.fn(),
      project: jest.fn().mockReturnValue({ x: 100, y: 100 }),
      queryRenderedFeatures: jest.fn().mockReturnValue(features),
      setFeatureState: jest.fn(),
      getLayer: jest.fn().mockReturnValue({ type: "fill" }),
      getLayoutProperty: jest.fn(() => "visible"),
      getPaintProperty: jest.fn(() => NULL_GATED_OPACITY),
      ...mockMapControls,
    });
    const hoverOver = (layers, features, prepareMap) => {
      const leftMap = makeMap(features);
      const rightMap = makeMap(features);
      prepareMap?.(leftMap);
      prepareMap?.(rightMap);
      useDualMaps.mockReturnValue({ leftMap, rightMap, isMapReady: true });
      const context = {
        ...mockMapContext,
        state: { ...mockMapContext.state, layers },
      };
      render(
        <ThemeProvider theme={theme}>
          <FilterContext.Provider value={mockFilterContext}>
            <MapContext.Provider value={context}>
              <DualMaps {...props} />
            </MapContext.Provider>
          </FilterContext.Provider>
        </ThemeProvider>
      );
      const mousemoveCall = leftMap.on.mock.calls.find((call) => call[0] === "mousemove");
      act(() =>
        mousemoveCall[1]({ point: { x: 150, y: 150 }, lngLat: { lng: -0.1, lat: 51.5 } })
      );
      return [leftMap, rightMap];
    };
    const feature = (state) => ({
      id: 1,
      layer: { id: "zones", source: "zones" },
      properties: { name: "Test Feature" },
      state,
    });

    it("gives no hover effect on either map to an invisible no-data feature", () => {
      const maps = hoverOver(
        { zones: { shouldHaveTooltipOnHover: true, isStylable: true } },
        [feature({})]
      );

      maps.forEach((map) => {
        expect(map.queryRenderedFeatures).toHaveBeenCalled();
        expect(map.setFeatureState).not.toHaveBeenCalledWith(expect.anything(), { hover: true });
      });
    });

    it("still hovers a feature with data on both maps", () => {
      const maps = hoverOver(
        { zones: { shouldHaveTooltipOnHover: true, isStylable: true } },
        [feature({ value: 5 })]
      );

      maps.forEach((map) => {
        expect(map.setFeatureState).toHaveBeenCalledWith(
          expect.objectContaining({ id: 1 }),
          { hover: true }
        );
      });
    });

    it("hovers an invisible no-data feature on both maps when hoverNulls is true", () => {
      const maps = hoverOver(
        { zones: { shouldHaveTooltipOnHover: true, isStylable: true, hoverNulls: true } },
        [feature({})]
      );

      maps.forEach((map) => {
        expect(map.setFeatureState).toHaveBeenCalledWith(
          expect.objectContaining({ id: 1 }),
          { hover: true }
        );
      });
    });

    describe("with the opacity slider at 0", () => {
      const setSliderToZero = (map) => {
        map.getPaintProperty.mockReturnValue([
          "case",
          ["==", ["feature-state", "value"], null],
          0,
          0,
        ]);
        recordSliderOpacity(map, "zones", 0);
      };

      it("gives no hover effect on either map to a feature with data", () => {
        const maps = hoverOver(
          { zones: { shouldHaveTooltipOnHover: true, isStylable: true } },
          [feature({ value: 5 })],
          setSliderToZero
        );

        maps.forEach((map) => {
          expect(map.queryRenderedFeatures).toHaveBeenCalled();
          expect(map.setFeatureState).not.toHaveBeenCalledWith(expect.anything(), { hover: true });
        });
      });

      it("gives no hover effect on either map when hoverNulls is true", () => {
        const maps = hoverOver(
          { zones: { shouldHaveTooltipOnHover: true, isStylable: true, hoverNulls: true } },
          [feature({})],
          setSliderToZero
        );

        maps.forEach((map) => {
          expect(map.queryRenderedFeatures).toHaveBeenCalled();
          expect(map.setFeatureState).not.toHaveBeenCalledWith(expect.anything(), { hover: true });
        });
      });
    });
  });

  it("Test function getCanvas() is called", () => {
    render(
      <ThemeProvider theme={theme}>
        <FilterContext.Provider value={mockFilterContext}>
          <MapContext.Provider value={mockMapContext}>
            <DualMaps {...props} />
          </MapContext.Provider>
        </FilterContext.Provider>
      </ThemeProvider>
    );
    expect(on).toHaveBeenCalledWith(
      "mouseenter",
      "layer1",
      expect.any(Function)
    );
    expect(on).toHaveBeenCalledWith(
      "mouseleave",
      "layer1",
      expect.any(Function)
    );
  });
});

describe("Test with shouldHaveLabel = true", () => {
  beforeEach(() => {
    mockMapContext = {
      ...mockMapContext,
      state: {
        ...mockMapContext.state,
        layers: {
          first: {
            shouldHaveLabel: true,
          },
          layer1: {
            shouldHaveLabel: true,
          },
        },
      },
    };
  });
  it("Test handleZoom function is called", () => {
    render(
      <ThemeProvider theme={theme}>
        <FilterContext.Provider value={mockFilterContext}>
          <MapContext.Provider value={mockMapContext}>
            <DualMaps {...props} />
          </MapContext.Provider>
        </FilterContext.Provider>
      </ThemeProvider>
    );
  });

  it.each([
    ["visible", "visible"],
    ["none", "none"],
  ])(
    "when zoomed in and the parent layer is '%s', sets label visibility to '%s'",
    (parentVisibility, expectedLabelVisibility) => {
      const zoomOn = jest.fn((event, callback) => {
        if (event === "zoomend") callback();
      });
      const makeMap = (type) => ({
        off: jest.fn(),
        on: zoomOn,
        getCanvas: jest.fn(() => ({ style: {} })),
        getLayer: jest.fn(() => true),
        getZoom: jest.fn(() => 14), // above the default label zoom of 12
        getLayoutProperty: jest.fn(() => parentVisibility),
        setLayoutProperty: jest.fn(),
        type,
        ...mockMapControls,
      });
      const leftMap = makeMap("left");
      const rightMap = makeMap("right");
      useDualMaps.mockReturnValue({
        leftMap,
        rightMap,
        isMapStyleLoaded: "isMapStyleLoaded",
        isMapLoaded: "isMapLoaded",
        isMapReady: "isMapReady",
      });

      render(
        <ThemeProvider theme={theme}>
          <FilterContext.Provider value={mockFilterContext}>
            <MapContext.Provider value={mockMapContext}>
              <DualMaps {...props} />
            </MapContext.Provider>
          </FilterContext.Provider>
        </ThemeProvider>
      );

      [leftMap, rightMap].forEach((map) => {
        expect(map.getLayoutProperty).toHaveBeenCalledWith("first", "visibility");
        expect(map.setLayoutProperty).toHaveBeenCalledWith(
          "first-label",
          "visibility",
          expectedLabelVisibility
        );
      });
    }
  );
});

describe("Tests when apiRequest is not null", () => {
  beforeEach(() => {
    mockMapContext = {
      ...mockMapContext,
      state: {
        ...mockMapContext.state,
        layers: {
          first: {
            // shouldHaveLabel: true,
            customTooltip: true,
            shouldHaveTooltipOnHover: true,
          },
          layer1: {
            shouldHaveLabel: true,
            customTooltip: true,
            shouldHaveTooltipOnHover: true,
          },
          id: {
            hoverNulls: false,
            customTooltip: {
              url: "/url-{id}",
              htmlTemplate: "<p>paragraph</p>",
              customFormattingFunctions: "customFormattingFunctions",
            },
          },
        },
      },
    };

    api.baseService.get.mockResolvedValue(true);

    const on = jest.fn((event, callback) => {
      if (event === "mousemove") {
        callback({
          lngLat: { lng: 0, lat: 0 },
          point: { x: 100, y: 100 },
        });
      }
    });
    const off = jest.fn();
    const getCanvas = jest.fn();
    const getLayer = jest.fn();
    const project = jest.fn();
    const setFeatureState = jest.fn();
    const queryRenderedFeatures = jest.fn();
    getLayer.mockReturnValue(true);
    project.mockReturnValue(true);
    queryRenderedFeatures.mockReturnValue([
      {
        layer: { id: "id", "source-layer": "sourceLayer", source: "source" },
        id: "id",
        state: { value: "value" },
        properties: { name: "name" },
      },
    ]);
    useDualMaps.mockReturnValue({
      leftMap: {
        off: off,
        on: on,
        getCanvas: getCanvas,
        getLayer: getLayer,
        project: project,
        queryRenderedFeatures: queryRenderedFeatures,
        setFeatureState: setFeatureState,
        type: "left",
        ...mockMapControls,
      },
      rightMap: {
        off: off,
        on: on,
        getLayer: getLayer,
        project: project,
        queryRenderedFeatures: queryRenderedFeatures,
        setFeatureState: setFeatureState,
        type: "right",
        ...mockMapControls,
      },
      isMapStyleLoaded: "isMapStyleLoaded",
      isMapLoaded: "isMapLoaded",
      isMapReady: "isMapReady",
    });

    // fake timer for mock setTimeout
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });
  it("Basic test", async () => {
    render(
      <ThemeProvider theme={theme}>
        <FilterContext.Provider value={mockFilterContext}>
          <MapContext.Provider value={mockMapContext}>
            <DualMaps {...props} />
          </MapContext.Provider>
        </FilterContext.Provider>
      </ThemeProvider>
    );
    await waitFor(() => {
      expect(api.baseService.get).toHaveBeenCalledWith(
        "/url-id",
        expect.objectContaining({
          signal: expect.any(AbortSignal),
        })
      );
    });
  });
});

describe("Tests when features is null", () => {
  let setFeatureState;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();

    mockMapContext = {
      ...mockMapContext,
      state: {
        ...mockMapContext.state,
        layers: {
          id: {
            hoverNulls: false,
            shouldHaveTooltipOnHover: true,
            customTooltip: {
              url: "/url-{id}",
              htmlTemplate: "<p>paragraph</p>",
              customFormattingFunctions: {},
            },
          },
        },
      },
    };

    api.baseService.get.mockResolvedValue(true);

    const on = jest.fn((event, callback) => {
      if (event === "mousemove") {
        callback({
          lngLat: { lng: 0, lat: 0 },
          point: { x: 100, y: 100 },
        });
      }
    });
    const off = jest.fn();
    const getCanvas = jest.fn();
    const getLayer = jest.fn().mockReturnValue(true);
    const project = jest.fn().mockReturnValue(true);
    const queryRenderedFeatures = jest.fn().mockReturnValue([]);

    setFeatureState = jest.fn();

    useDualMaps.mockReturnValue({
      leftMap: {
        off,
        on,
        getCanvas,
        getLayer,
        project,
        queryRenderedFeatures,
        setFeatureState,
        type: "left",
        ...mockMapControls,
      },
      rightMap: {
        off,
        on,
        getLayer,
        project,
        queryRenderedFeatures,
        setFeatureState,
        type: "right",
        ...mockMapControls,
      },
      isMapStyleLoaded: true,
      isMapLoaded: true,
      isMapReady: true,
    });
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  // TO CONTINUE
  it("should call setFeatureState when features is empty", () => {
    render(
      <ThemeProvider theme={theme}>
        <FilterContext.Provider value={mockFilterContext}>
          <MapContext.Provider value={mockMapContext}>
            <DualMaps {...props} />
          </MapContext.Provider>
        </FilterContext.Provider>
      </ThemeProvider>
    );

    // expect(setFeatureState).toHaveBeenCalled();
  });
});
