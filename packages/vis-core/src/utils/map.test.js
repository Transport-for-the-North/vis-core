import {
  buildCategoricalLegendKey,
  resolveCategoricalColours,
  getMetricDefinition,
  reclassifyData,
  fitBandsToCount,
  getWidthProperty,
  isBasePlaceLabelLayer,
  moveTownCityLabelsToTop,
  TOWN_CITY_LABEL_LAYER_IDS,
  createPaintProperty,
  resetPaintProperty,
  isFeatureHoverable,
  isLayerZeroedBySlider,
  isNoDataHiddenByPaint,
  recordSliderOpacity,
  updateOpacityExpression,
} from "./map";
import { DisplayMode } from "enums";

describe("buildCategoricalLegendKey", () => {
  it("normalises field names and values into a stable key", () => {
    expect(
      buildCategoricalLegendKey({ fieldName: " Value ", value: " High Risk " })
    ).toBe("value::high risk");
  });

  it("returns null for empty field names or values", () => {
    expect(buildCategoricalLegendKey({ fieldName: "", value: "A" })).toBeNull();
    expect(buildCategoricalLegendKey({ fieldName: "value", value: "  " })).toBeNull();
  });
});

describe("resolveCategoricalColours", () => {
  it("reuses cached colours and only creates entries for unseen categories", () => {
    const cache = {
      "value::a": {
        label: "A",
        colour: "#111111",
        fieldName: "value",
        schemeName: "scheme-a",
      },
    };

    const result = resolveCategoricalColours({
      bins: ["B", "A"],
      colours: ["#aaaaaa", "#bbbbbb"],
      cache,
      fieldName: "value",
      schemeName: "scheme-a",
    });

    expect(result.resolvedBins).toEqual(["A", "B"]);
    expect(result.resolvedColours).toEqual(["#111111", "#aaaaaa"]);
    expect(result.newCacheEntries).toEqual({
      "value::b": {
        label: "B",
          colour: "#aaaaaa",
        fieldName: "value",
        schemeName: "scheme-a",
      },
    });
  });

  it("keeps the same categorical colours when filters change the visible categories", () => {
    const cache = {
      "value::alpha": {
        label: "Alpha",
        colour: "#123456",
        fieldName: "value",
        schemeName: "scheme-a",
      },
      "value::beta": {
        label: "Beta",
        colour: "#654321",
        fieldName: "value",
        schemeName: "scheme-a",
      },
      "value::gamma": {
        label: "Gamma",
        colour: "#abcdef",
        fieldName: "value",
        schemeName: "scheme-a",
      },
    };

    const result = resolveCategoricalColours({
      bins: ["Gamma", "Alpha"],
      colours: ["#ff0000", "#00ff00"],
      cache,
      fieldName: "value",
      schemeName: "scheme-b",
    });

    expect(result.resolvedBins).toEqual(["Alpha", "Gamma"]);
    expect(result.resolvedColours).toEqual(["#123456", "#abcdef"]);
    expect(result.newCacheEntries).toEqual({});
  });

  it("does not assign duplicate colours when cached categories already use earlier palette colours", () => {
    const cache = {
      "value::gamma": {
        label: "Gamma",
        colour: "#111111",
        fieldName: "value",
        schemeName: "scheme-a",
      },
    };

    const result = resolveCategoricalColours({
      bins: ["Alpha", "Beta", "Gamma"],
      colours: ["#111111", "#222222", "#333333"],
      cache,
      fieldName: "value",
      schemeName: "scheme-a",
    });

    expect(result.resolvedBins).toEqual(["Alpha", "Beta", "Gamma"]);
    expect(result.resolvedColours).toEqual(["#222222", "#333333", "#111111"]);
    expect(new Set(result.resolvedColours).size).toBe(3);
  });
});

// ---------------------------------------------------------------------------
// getMetricDefinition
// ---------------------------------------------------------------------------

/** Minimal defaultBands fixture used across getMetricDefinition tests. */
const makeDefaultBands = () => [
  {
    name: "trse",
    metric: [
      { name: "trse", values: [0, 10, 20, 30], colours: ["#fff", "#ccc", "#999", "#333"] },
      { name: "other", values: [1, 2, 3], colours: ["#aaa", "#bbb", "#ccc"] },
    ],
  },
];

/** Minimal currentPage with a category matching the bands fixture. */
const makeCurrentPage = (overrides = {}) => ({
  category: "trse",
  pageName: "trse-page",
  ...overrides,
});

describe("getMetricDefinition", () => {
  describe("bandMetricName option (primary API)", () => {
    it("returns the matching metric when bandMetricName resolves", () => {
      const result = getMetricDefinition(
        makeDefaultBands(),
        makeCurrentPage(),
        {},
        { bandMetricName: "trse" }
      );
      expect(result).toMatchObject({ name: "trse" });
    });

    it("falls through to filter-based resolution when bandMetricName does not match any metric", () => {
      const currentPage = makeCurrentPage({
        config: {
          filters: [{ containsLegendInfo: true, paramName: "metric" }],
        },
      });
      const queryParams = { metric: { value: "other" } };

      const result = getMetricDefinition(
        makeDefaultBands(),
        currentPage,
        queryParams,
        { bandMetricName: "nonexistent" }
      );

      // Should fall through and resolve via the filter path.
      expect(result).toMatchObject({ name: "other" });
    });

    it("returns null when bandMetricName does not match and there is no filter path", () => {
      const result = getMetricDefinition(
        makeDefaultBands(),
        makeCurrentPage(),
        {},
        { bandMetricName: "nonexistent" }
      );
      expect(result).toBeNull();
    });
  });

  describe("filter-based resolution (no bandMetricName)", () => {
    it("resolves via the containsLegendInfo filter when no bandMetricName is given", () => {
      const currentPage = makeCurrentPage({
        config: {
          filters: [{ containsLegendInfo: true, paramName: "metric" }],
        },
      });
      const queryParams = { metric: { value: "other" } };

      const result = getMetricDefinition(makeDefaultBands(), currentPage, queryParams);
      expect(result).toMatchObject({ name: "other" });
    });

    it("returns null when the filter param value does not match any metric", () => {
      const currentPage = makeCurrentPage({
        config: {
          filters: [{ containsLegendInfo: true, paramName: "metric" }],
        },
      });
      const queryParams = { metric: { value: "unknown" } };

      const result = getMetricDefinition(makeDefaultBands(), currentPage, queryParams);
      expect(result).toBeNull();
    });

    it("returns null when defaultBands is empty", () => {
      const result = getMetricDefinition([], makeCurrentPage(), {}, { bandMetricName: "trse" });
      expect(result).toBeNull();
    });

    it("returns null when defaultBands is undefined", () => {
      const result = getMetricDefinition(undefined, makeCurrentPage(), {});
      expect(result).toBeNull();
    });

    it("resolves page category via pageName when category is absent", () => {
      const currentPage = { pageName: "trse" };
      const result = getMetricDefinition(
        makeDefaultBands(),
        currentPage,
        {},
        { bandMetricName: "trse" }
      );
      expect(result).toMatchObject({ name: "trse" });
    });
  });

  describe("display mode resolution", () => {
    /** Bands carrying per-metric entries plus a display-mode entry for the category. */
    const makeDisplayModeBands = () => [
      {
        name: "trse",
        metric: [
          {
            name: "trse",
            values: [0, 10, 20, 30],
            differenceValues: [-30, -10, 0, 10, 30],
            colours: ["#fff", "#ccc", "#999", "#333"],
          },
          {
            name: DisplayMode.PCT_DIFFERENCE,
            differenceValues: [-100, -50, 0, 50, 100],
          },
        ],
      },
    ];

    const makeDisplayModePage = () => ({
      category: "trse",
      pageName: "trse-page",
      config: {
        filters: [{ containsLegendInfo: true, paramName: "metric" }],
      },
    });

    it("returns the metric's own bands when the mode has no matching entry", () => {
      const result = getMetricDefinition(
        makeDisplayModeBands(),
        makeDisplayModePage(),
        { metric: { value: "trse" } },
        { displayMode: DisplayMode.ABSOLUTE }
      );
      expect(result.differenceValues).toEqual([-30, -10, 0, 10, 30]);
    });

    it("returns the mode entry when one is named after the active display mode", () => {
      const result = getMetricDefinition(
        makeDisplayModeBands(),
        makeDisplayModePage(),
        { metric: { value: "trse" } },
        { displayMode: DisplayMode.PCT_DIFFERENCE }
      );
      expect(result.differenceValues).toEqual([-100, -50, 0, 50, 100]);
    });

    it("replaces the metric definition outright rather than merging into it", () => {
      const result = getMetricDefinition(
        makeDisplayModeBands(),
        makeDisplayModePage(),
        { metric: { value: "trse" } },
        { displayMode: DisplayMode.PCT_DIFFERENCE }
      );
      // The metric's absolute-scale keys must not leak into the percentage view.
      expect(result.values).toBeUndefined();
      expect(result.colours).toBeUndefined();
    });

    it("lets the mode entry win over an explicit bandMetricName", () => {
      const result = getMetricDefinition(
        makeDisplayModeBands(),
        makeDisplayModePage(),
        {},
        { bandMetricName: "trse", displayMode: DisplayMode.PCT_DIFFERENCE }
      );
      expect(result.differenceValues).toEqual([-100, -50, 0, 50, 100]);
    });

    it("ignores display mode when the caller supplies none", () => {
      const result = getMetricDefinition(makeDisplayModeBands(), makeDisplayModePage(), {
        metric: { value: "trse" },
      });
      expect(result.differenceValues).toEqual([-30, -10, 0, 10, 30]);
    });

    it("falls back to the metric's bands when the mode has no configured entry", () => {
      // A mode needs no bands.js entry to be usable; callers then classify from the data.
      const result = getMetricDefinition(
        makeDisplayModeBands(),
        makeDisplayModePage(),
        { metric: { value: "trse" } },
        { displayMode: DisplayMode.DIFFERENCE }
      );
      expect(result).toMatchObject({ name: "trse" });
    });
  });
});

describe("reclassifyData", () => {
  let warnSpy;

  beforeEach(() => {
    warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    warnSpy.mockRestore();
  });

  it.each([
    ["a { data } envelope", { data: [{ id: 1, value: 5 }] }],
    ["an error payload", { detail: "Not found" }],
    ["a string", "no data"],
    ["undefined", undefined],
  ])("returns no bins and warns when given %s", (_label, data) => {
    expect(reclassifyData(data, "polygon-continuous", "q", [], {}, {})).toEqual([]);
    expect(warnSpy).toHaveBeenCalled();
  });

  it("still classifies a valid array of records", () => {
    const data = [1, 2, 3, 4, 5, 6, 7, 8].map((value, id) => ({ id, value }));
    const bins = reclassifyData(data, "polygon-continuous", "q", [], {}, {});

    expect(Array.isArray(bins)).toBe(true);
    expect(bins.length).toBeGreaterThan(1);
    expect(warnSpy).not.toHaveBeenCalled();
  });
});

describe("fitBandsToCount", () => {
  it("trims continuous bands from the top end", () => {
    expect(fitBandsToCount([0, 10, 20, 30], 2)).toEqual([0, 10]);
  });

  it("pads continuous bands upwards in steps of 1", () => {
    expect(fitBandsToCount([0, 10, 20], 5)).toEqual([0, 10, 20, 21, 22]);
  });

  it("trims diverging bands from both ends", () => {
    expect(
      fitBandsToCount([-40, -20, -10, 0, 10, 20, 40], 3, { diverging: true })
    ).toEqual([-10, 0, 10]);
  });

  it("pads diverging bands at both ends in steps of 1", () => {
    expect(fitBandsToCount([-10, 0, 10], 7, { diverging: true })).toEqual([
      -12, -11, -10, 0, 10, 11, 12,
    ]);
  });

  it("returns an unchanged copy for the same or an invalid count", () => {
    const source = [0, 10, 20];
    expect(fitBandsToCount(source, 3)).toEqual(source);
    expect(fitBandsToCount(source, 3)).not.toBe(source);
    expect(fitBandsToCount(source, undefined)).toEqual(source);
    expect(fitBandsToCount(source, 0)).toEqual(source);
  });
});

describe("reclassifyData bandCount", () => {
  // 1..100: enough distinct values for every method to produce a full set of bands.
  const continuousData = Array.from({ length: 100 }, (_, i) => ({ id: i, value: i + 1 }));
  // -100..100 without zero, so diverging bands can be mirrored about zero.
  const divergingData = Array.from({ length: 200 }, (_, i) => ({
    id: i,
    value: i < 100 ? -(i + 1) : i - 99,
  }));

  const classify = (data, style, method, options = {}) =>
    reclassifyData(data, style, method, [], {}, {}, options);

  // Skewed like real transport data: most values low, a long tail of high ones. This is
  // what broke chroma's k-means and the old standard deviation breaks.
  let seed = 1;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const skewedValues = Array.from({ length: 2000 }, () =>
    Math.round(Math.exp(random() * 3 + random() * 3 + random() * 2))
  );
  const skewedData = skewedValues.map((value, id) => ({ id, value }));
  // Same magnitudes with mixed signs, and some zeros (no change).
  const skewedDivergingData = skewedValues.map((value, id) => ({
    id,
    value: id % 10 === 0 ? 0 : id % 2 === 0 ? -value : value,
  }));

  describe("continuous", () => {
    describe.each([
      ["evenly spread", continuousData],
      ["skewed", skewedData],
    ])("%s data", (_label, data) => {
      it.each(["q", "e", "j", "k", "s"])(
        "method %s returns exactly the chosen number of bands, starting at 0",
        (method) => {
          [3, 4, 5, 6, 7, 9].forEach((bandCount) => {
            const bins = classify(data, "polygon-continuous", method, { bandCount });
            expect(bins).toHaveLength(bandCount);
            expect(bins[0]).toBe(0);
            bins.slice(1).forEach((value, i) => expect(value).toBeGreaterThan(bins[i]));
          });
        }
      );
    });

    it.each(["l", "h"])(
      "method %s never returns more than the chosen number of bands",
      (method) => {
        [2, 4, 6].forEach((bandCount) => {
          const bins = classify(continuousData, "polygon-continuous", method, { bandCount });
          expect(bins.length).toBeLessThanOrEqual(bandCount);
          expect(bins.length).toBeGreaterThan(0);
        });
      }
    );

    it.each([
      ["q", 9],
      ["e", 9],
      ["j", 8],
      ["k", 9],
      ["s", 7],
    ])("method %s at its natural count (%i) matches the output with no bandCount", (method, n) => {
      expect(
        classify(continuousData, "polygon-continuous", method, { bandCount: n })
      ).toEqual(classify(continuousData, "polygon-continuous", method));
    });

    it("ignores bandCount for custom bands", () => {
      const customBands = [0, 50, 75];
      expect(
        classify(continuousData, "polygon-continuous", "c", { customBands, bandCount: 7 })
      ).toEqual(customBands);
    });
  });

  describe("diverging", () => {
    describe.each([
      ["evenly spread", divergingData],
      ["skewed, with zeros", skewedDivergingData],
    ])("%s data", (_label, data) => {
      it.each(["q", "e", "j", "k", "s"])(
        "method %s returns the chosen odd count, mirrored about a 0 midpoint",
        (method) => {
          [3, 5, 7, 9].forEach((bandCount) => {
            const bins = classify(data, "polygon-diverging", method, { bandCount });
            expect(bins).toHaveLength(bandCount);
            const mid = (bandCount - 1) / 2;
            expect(bins[mid]).toBe(0);
            bins.forEach((value, i) => {
              expect(value).toBeCloseTo(-bins[bins.length - 1 - i]);
            });
          });
        }
      );
    });

    it("head/tail keeps the 0 midpoint and never exceeds the chosen count", () => {
      [3, 5, 7].forEach((bandCount) => {
        const bins = classify(divergingData, "polygon-diverging", "h", { bandCount });
        expect(bins.length).toBeLessThanOrEqual(bandCount);
        expect(bins[(bins.length - 1) / 2]).toBe(0);
        bins.forEach((value, i) => {
          expect(value).toBeCloseTo(-bins[bins.length - 1 - i]);
        });
      });
    });

    it.each(["q", "e", "j", "k", "s", "h"])(
      "method %s at 9 bands matches the output with no bandCount",
      (method) => {
        expect(
          classify(divergingData, "polygon-diverging", method, { bandCount: 9 })
        ).toEqual(classify(divergingData, "polygon-diverging", method));
      }
    );

    it("returns the zero-and-above half for line layers", () => {
      const bins = classify(divergingData, "line-diverging", "q", { bandCount: 5 });
      expect(bins).toHaveLength(3);
      expect(bins[0]).toBe(0);
    });
  });

  describe("default classification with configured bands", () => {
    const defaultBands = [
      {
        name: "trse",
        metric: [
          {
            name: "trse",
            values: [0, 10, 20, 30],
            differenceValues: [-20, -10, 0, 10, 20],
          },
        ],
      },
    ];
    const classifyDefault = (style, bandCount) =>
      reclassifyData(continuousData, style, "d", defaultBands, { category: "trse" }, {}, {
        bandMetricName: "trse",
        bandCount,
      });

    it("trims continuous configured values from the top end", () => {
      expect(classifyDefault("polygon-continuous", 2)).toEqual([0, 10]);
    });

    it("restores, then pads, continuous configured values when growing", () => {
      expect(classifyDefault("polygon-continuous", 4)).toEqual([0, 10, 20, 30]);
      expect(classifyDefault("polygon-continuous", 6)).toEqual([0, 10, 20, 30, 31, 32]);
    });

    it("trims diverging configured values from both ends", () => {
      expect(classifyDefault("polygon-diverging", 3)).toEqual([-10, 0, 10]);
    });

    it("pads diverging configured values at both ends", () => {
      expect(classifyDefault("polygon-diverging", 7)).toEqual([-21, -20, -10, 0, 10, 20, 21]);
    });

    it("returns the zero-and-above half for diverging line layers", () => {
      expect(classifyDefault("line-diverging", 7)).toEqual([0, 10, 20, 21]);
    });

    it("leaves configured values untouched without a bandCount", () => {
      expect(classifyDefault("polygon-continuous", undefined)).toEqual([0, 10, 20, 30]);
      expect(classifyDefault("polygon-diverging", undefined)).toEqual([-20, -10, 0, 10, 20]);
    });
  });
});

describe("getWidthProperty", () => {
  let warnSpy;

  beforeEach(() => {
    warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    warnSpy.mockRestore();
  });

  it("returns line-width for line layers", () => {
    expect(getWidthProperty("line")).toBe("line-width");
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("returns circle-radius for circle layers", () => {
    expect(getWidthProperty("circle")).toBe("circle-radius");
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("returns undefined without warning for fill, symbol, raster, and background layers", () => {
    expect(getWidthProperty("fill")).toBeUndefined();
    expect(getWidthProperty("symbol")).toBeUndefined();
    expect(getWidthProperty("raster")).toBeUndefined();
    expect(getWidthProperty("background")).toBeUndefined();
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("warns and returns undefined for unknown layer types", () => {
    expect(getWidthProperty("unknown-type")).toBeUndefined();
    expect(warnSpy).toHaveBeenCalledWith("Unable to get width property name for layerType unknown-type");
  });
});

describe("isBasePlaceLabelLayer", () => {
  it("identifies standard place-label symbol layers", () => {
    expect(
      isBasePlaceLabelLayer({
        id: "place_town",
        type: "symbol",
      })
    ).toBe(true);

    expect(
      isBasePlaceLabelLayer({
        id: "place_city",
        type: "symbol",
      })
    ).toBe(true);

    expect(
      isBasePlaceLabelLayer({
        id: "place_village",
        type: "symbol",
      })
    ).toBe(true);

    expect(
      isBasePlaceLabelLayer({
        id: "place_country_major",
        type: "symbol",
      })
    ).toBe(true);
  });

  it("identifies additional place-prefix symbol layers", () => {
    expect(
      isBasePlaceLabelLayer({
        id: "place_region",
        type: "symbol",
      })
    ).toBe(true);

    expect(
      isBasePlaceLabelLayer({
        id: "place-suburb",
        type: "symbol",
      })
    ).toBe(true);
  });

  it("rejects non-symbol and non-place layers", () => {
    expect(
      isBasePlaceLabelLayer({
        id: "place_boundaries",
        type: "line",
      })
    ).toBe(false);

    expect(
      isBasePlaceLabelLayer({
        id: "custom-polygon-layer",
        type: "fill",
      })
    ).toBe(false);

    expect(
      isBasePlaceLabelLayer({
        id: "water",
        type: "symbol",
      })
    ).toBe(false);

    expect(isBasePlaceLabelLayer(null)).toBe(false);
    expect(isBasePlaceLabelLayer({})).toBe(false);
  });

  it("does not target application-owned place-prefixed layers when base sources are known", () => {
    const baseSourceIds = new Set(["openmaptiles"]);

    expect(
      isBasePlaceLabelLayer(
        { id: "place_markers", type: "symbol", source: "app-source" },
        baseSourceIds
      )
    ).toBe(false);

    expect(
      isBasePlaceLabelLayer(
        { id: "place_town", type: "symbol", source: "openmaptiles" },
        baseSourceIds
      )
    ).toBe(true);
  });
});

describe("isNoDataHiddenByPaint", () => {
  const makeMap = (type, opacity) => ({
    getLayer: () => ({ type }),
    getPaintProperty: () => opacity,
  });
  const opacityPropByType = { fill: "fill-opacity", line: "line-opacity", circle: "circle-opacity" };

  it.each([
    ["polygon-continuous", "fill"],
    ["polygon-diverging", "fill"],
    ["line-continuous", "line"],
    ["line-diverging", "line"],
    ["line-categorical", "line"],
    ["circle-continuous", "circle"],
    ["circle-diverging", "circle"],
    ["circle-categorical", "circle"],
    ["point-continuous", "circle"],
    ["point-diverging", "circle"],
    ["polygon-stepped", "fill"],
    ["polygon-likert", "fill"],
    ["line-stepped", "line"],
    ["line-likert", "line"],
  ])("detects the no-data rule in the real %s paint", (style, type) => {
    const paint = createPaintProperty([0, 10], style, ["#000", "#fff"], 0.5);
    const map = makeMap(type, paint[opacityPropByType[type]]);

    expect(isNoDataHiddenByPaint(map, "layer", { isStylable: true })).toBe(true);
  });

  it("does not treat real polygon-categorical paint as hiding no-data features", () => {
    const paint = createPaintProperty([0, 10], "polygon-categorical", ["#000", "#fff"], 0.5);
    const map = makeMap("fill", paint["fill-opacity"]);

    expect(isNoDataHiddenByPaint(map, "layer", { isStylable: true })).toBe(false);
  });

  it("still detects the rule after the opacity slider has changed it, including to 0", () => {
    const paint = createPaintProperty([0, 10], "polygon-continuous", ["#000", "#fff"], 0.5);

    [0.3, 0].forEach((sliderValue) => {
      const opacity = updateOpacityExpression(paint["fill-opacity"], sliderValue);
      expect(isNoDataHiddenByPaint(makeMap("fill", opacity), "layer")).toBe(true);
    });
  });

  it("treats a constant 0 as hidden only on stylable layers", () => {
    expect(isNoDataHiddenByPaint(makeMap("fill", 0), "layer", { isStylable: true })).toBe(true);
    expect(isNoDataHiddenByPaint(makeMap("fill", 0), "layer", { isStylable: false })).toBe(false);
  });

  it("does not treat other opacity values as hiding no-data features", () => {
    const stylable = { isStylable: true };
    const unrelatedRule = ["case", ["get", "isOpen"], 0, 1];

    expect(isNoDataHiddenByPaint(makeMap("fill", 0.65), "layer", stylable)).toBe(false);
    expect(isNoDataHiddenByPaint(makeMap("fill", undefined), "layer", stylable)).toBe(false);
    expect(isNoDataHiddenByPaint(makeMap("fill", unrelatedRule), "layer", stylable)).toBe(false);
  });

  it("returns false for other layer types and for missing layers", () => {
    const stylable = { isStylable: true };

    expect(isNoDataHiddenByPaint(makeMap("symbol", 0), "layer", stylable)).toBe(false);
    expect(isNoDataHiddenByPaint({ getLayer: () => undefined }, "layer", stylable)).toBe(false);
  });
});

describe("isFeatureHoverable", () => {
  const hidingMap = {
    getLayer: () => ({ type: "fill" }),
    getPaintProperty: () => ["case", ["==", ["feature-state", "value"], null], 0, 0.65],
  };
  const visibleMap = {
    getLayer: () => ({ type: "fill" }),
    getPaintProperty: () => 0.65,
  };
  const noData = { layer: { id: "layer" }, state: {} };

  it("always allows features with data, including a value of 0", () => {
    const strictest = { shouldHaveHoverOnlyOnData: true, hoverNulls: false };

    [5, 0].forEach((value) => {
      const feature = { layer: { id: "layer" }, state: { value } };
      expect(isFeatureHoverable(hidingMap, feature, strictest)).toBe(true);
    });
  });

  it("follows the paint when no flags are set", () => {
    expect(isFeatureHoverable(hidingMap, noData, {})).toBe(false);
    expect(isFeatureHoverable(visibleMap, noData, {})).toBe(true);
  });

  it("lets hoverNulls override the paint in both directions", () => {
    expect(isFeatureHoverable(hidingMap, noData, { hoverNulls: true })).toBe(true);
    expect(isFeatureHoverable(visibleMap, noData, { hoverNulls: false })).toBe(false);
  });

  it("gives shouldHaveHoverOnlyOnData priority over hoverNulls", () => {
    const config = { shouldHaveHoverOnlyOnData: true, hoverNulls: true };

    expect(isFeatureHoverable(visibleMap, noData, config)).toBe(false);
  });

  it("treats a feature without a state object as having no data", () => {
    expect(isFeatureHoverable(hidingMap, { layer: { id: "layer" } }, {})).toBe(false);
  });
});

describe("isLayerZeroedBySlider", () => {
  const makeMap = (opacity, type = "fill") => ({
    getLayer: () => ({ type }),
    getPaintProperty: () => opacity,
  });
  const NULL_RULE = ["==", ["feature-state", "value"], null];

  it("is true after the slider sets a layer to 0, for a rule or a plain number", () => {
    [["case", NULL_RULE, 0, 0], 0].forEach((opacity) => {
      const map = makeMap(opacity);
      recordSliderOpacity(map, "layer", 0);

      expect(isLayerZeroedBySlider(map, "layer")).toBe(true);
    });
  });

  it("covers icon layers", () => {
    const map = makeMap(["case", ["boolean", ["feature-state", "hover"], false], 0, 0], "symbol");
    recordSliderOpacity(map, "layer", 0);

    expect(isLayerZeroedBySlider(map, "layer")).toBe(true);
  });

  it("is false for a layer that is invisible by design, as the slider never touched it", () => {
    expect(isLayerZeroedBySlider(makeMap(0), "layer")).toBe(false);
  });

  it("is false again once the slider moves back up", () => {
    const map = makeMap(["case", NULL_RULE, 0, 0.3]);
    recordSliderOpacity(map, "layer", 0);
    recordSliderOpacity(map, "layer", 0.3);

    expect(isLayerZeroedBySlider(map, "layer")).toBe(false);
  });

  it("ignores an out-of-date record when the layer is being drawn", () => {
    const map = makeMap(["case", NULL_RULE, 0, 0.65]);
    recordSliderOpacity(map, "layer", 0);

    expect(isLayerZeroedBySlider(map, "layer")).toBe(false);
  });

  it("keeps records separate for each map and layer", () => {
    const map = makeMap(0);
    const otherMap = makeMap(0);
    recordSliderOpacity(map, "layer", 0);

    expect(isLayerZeroedBySlider(otherMap, "layer")).toBe(false);
    expect(isLayerZeroedBySlider(map, "otherLayer")).toBe(false);
  });

  it("is false if the layer no longer exists", () => {
    const map = { getLayer: () => undefined, getPaintProperty: () => 0 };
    recordSliderOpacity(map, "layer", 0);

    expect(isLayerZeroedBySlider(map, "layer")).toBe(false);
  });
});

describe("moveTownCityLabelsToTop", () => {
  it("moves known label layers to the top of the map layer stack in order", () => {
    const existingLayers = new Set(["place_town", "place_city", "place_village"]);
    const moved = [];
    const mockMap = {
      getLayer: jest.fn((id) => (existingLayers.has(id) ? { id, type: "symbol" } : undefined)),
      moveLayer: jest.fn((id) => moved.push(id)),
      getStyle: jest.fn(() => ({
        layers: [
          { id: "background", type: "background" },
          { id: "place_town", type: "symbol" },
          { id: "place_village", type: "symbol" },
          { id: "place_custom", type: "symbol" },
        ],
      })),
    };
    existingLayers.add("place_custom");

    moveTownCityLabelsToTop(mockMap);

    expect(mockMap.moveLayer).toHaveBeenCalledWith("place_town");
    expect(mockMap.moveLayer).toHaveBeenCalledWith("place_village");
    expect(mockMap.moveLayer).toHaveBeenCalledWith("place_custom");
    expect(mockMap.moveLayer).not.toHaveBeenCalledWith("place_city_large");
  });

  it("does not move application-owned place labels when base sources are known", () => {
    const mockMap = {
      getLayer: jest.fn((id) => ({
        id,
        type: "symbol",
        source: id === "place_custom" ? "app-source" : "openmaptiles",
      })),
      moveLayer: jest.fn(),
      getStyle: jest.fn(() => ({
        layers: [
          { id: "place_town", type: "symbol", source: "openmaptiles" },
          { id: "place_custom", type: "symbol", source: "app-source" },
        ],
      })),
    };

    moveTownCityLabelsToTop(mockMap, new Set(["openmaptiles"]));

    expect(mockMap.moveLayer).toHaveBeenCalledWith("place_town");
    expect(mockMap.moveLayer).not.toHaveBeenCalledWith("place_custom");
  });

  it("safely handles maps without getLayer or moveLayer", () => {
    expect(() => moveTownCityLabelsToTop(null)).not.toThrow();
    expect(() => moveTownCityLabelsToTop({})).not.toThrow();
  });
});

// ---------------------------------------------------------------------------
// Stepped (Likert) styles
// ---------------------------------------------------------------------------

describe("stepped and Likert styles", () => {
  const bins = [0, 20, 40, 60, 80];
  const colours = ["#c1", "#c2", "#c3", "#c4", "#c5"];
  const expectedStep = [
    "step",
    ["feature-state", "value"],
    "#c1",
    20, "#c2",
    40, "#c3",
    60, "#c4",
    80, "#c5",
  ];

  describe("createPaintProperty", () => {
    it.each(["polygon-stepped", "polygon-likert"])(
      "builds a step fill-color for %s and hides null values",
      (style) => {
        const paint = createPaintProperty(bins, style, colours, 0.5);

        expect(paint["fill-color"]).toEqual(expectedStep);
        expect(paint["fill-opacity"]).toEqual([
          "case",
          ["==", ["feature-state", "value"], null],
          0,
          0.5,
        ]);
        expect(paint["fill-outline-color"]).toBe("rgba(255, 255, 0, 0)");
      }
    );

    it.each(["line-stepped", "line-likert"])(
      "builds a step line-color for %s and hides null values",
      (style) => {
        const paint = createPaintProperty(bins, style, colours, 0.8);

        expect(paint["line-color"]).toEqual(expectedStep);
        expect(paint["line-opacity"]).toEqual([
          "case",
          ["in", ["feature-state", "value"], ["literal", [null]]],
          0,
          0.8,
        ]);
      }
    );

    it("keeps a fixed line width when shouldFixLineWidth is true", () => {
      const paint = createPaintProperty(bins, "line-stepped", colours, 1, {
        shouldFixLineWidth: true,
        fixedLineWidth: 4,
      });

      expect(paint["line-width"]).toBe(4);
    });

    it("falls back to the default fixed width of 3 when no fixedLineWidth is given", () => {
      const paint = createPaintProperty(bins, "line-stepped", colours, 1, {
        shouldFixLineWidth: true,
      });

      expect(paint["line-width"]).toBe(3);
    });

    it("uses the same width interpolation as line-continuous when width is not fixed", () => {
      const stepped = createPaintProperty(bins, "line-stepped", colours, 1);
      const continuous = createPaintProperty(bins, "line-continuous", colours, 1);

      expect(stepped["line-width"]).toEqual(continuous["line-width"]);
      expect(stepped["line-offset"]).toEqual(continuous["line-offset"]);
    });

    it("honours defaultLineOffset", () => {
      const paint = createPaintProperty(bins, "line-stepped", colours, 1, {
        defaultLineOffset: 0,
      });

      expect(paint["line-offset"]).toBe(0);
    });

    it("returns a single colour instead of an invalid step when there is only one bin", () => {
      const paint = createPaintProperty([5], "polygon-stepped", ["#c1"], 0.5);

      expect(paint["fill-color"]).toBe("#c1");
    });
  });

  describe("resetPaintProperty", () => {
    it.each(["polygon-stepped", "polygon-likert"])("clears %s to transparent", (style) => {
      expect(resetPaintProperty(style)).toEqual(resetPaintProperty("polygon-continuous"));
    });

    it.each(["line-stepped", "line-likert"])("clears %s to transparent", (style) => {
      expect(resetPaintProperty(style)).toEqual(resetPaintProperty("line-continuous"));
    });
  });

  describe("reclassifyData", () => {
    const data = [5, 15, 25, 35, 45, 55, 65, 75, 85, 95].map((value, id) => ({ id, value }));

    it.each(["line-stepped", "line-likert", "polygon-stepped", "polygon-likert"])(
      "classifies %s numerically, the same as continuous",
      (style) => {
        const stepped = reclassifyData(data, style, "q", [], {}, {});
        const continuous = reclassifyData(data, "line-continuous", "q", [], {}, {});

        expect(stepped.length).toBeGreaterThan(1);
        expect(stepped).toEqual(continuous);
      }
    );

    it("returns configured band values as-is for the default classification", () => {
      const defaultBands = [
        {
          name: "risk",
          metric: [{ name: "risk", values: bins, colours }],
        },
      ];

      expect(
        reclassifyData(data, "line-stepped", "d", defaultBands, { category: "risk" }, {}, {
          bandMetricName: "risk",
        })
      ).toEqual(bins);
    });

    it("returns custom bands for the custom classification", () => {
      expect(
        reclassifyData(data, "polygon-likert", "c", [], {}, {}, { customBands: [1, 2, 3, 4, 5] })
      ).toEqual([1, 2, 3, 4, 5]);
    });
  });
});
