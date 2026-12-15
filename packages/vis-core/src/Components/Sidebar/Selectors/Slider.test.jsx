import { fireEvent, render, screen } from "@testing-library/react";
import { Slider } from "./Slider";
import { FilterContext, MapContext } from "contexts";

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
const mockFilterContext = {
  state: {
    dropdown: "dropdown",
    slider: "slider",
    toggle: "toggle",
    checkbox: "checkbox",
    mapFeatureSelect: "mapFeatureSelect",
    mapFeatureSelectWithControls: "mapFeatureSelectWithControls",
    mapFeatureSelectAndPan: "mapFeatureSelectAndPan",
    id: 14,
  },
  dispatch: jest.fn(),
};

let props = {
  filter: {
    min: 0,
    max: 1000,
    interval: 10,
    defaultValue: 0,
    id: "id"
  },
  onChange: jest.fn(),
};

describe("Slider component test", () => {
  it("Test without values in props", async () => {
    props = {
        ...props,
        filter: {
            ...props.filter,
            displayAs: {operation: "divide", operand: 10, unit: "m"}
        }
    }
    render(
      <FilterContext.Provider value={mockFilterContext}>
        <Slider {...props} />
      </FilterContext.Provider>
    );
    // Check the input in the render
    const input = screen.getByRole("slider");
    expect(input).toBeInTheDocument();

    // Check all attributes
    expect(input).toHaveAttribute("min", "0");
    expect(input).toHaveAttribute("max", "1000");
    expect(input).toHaveAttribute("step", "10");
    expect(input).toHaveAttribute("value", "14");

    // Change the slider's value
    await fireEvent.change(input, { target: { value: "54" } });
    expect(props.onChange).toHaveBeenCalled();
    expect(input).toHaveValue("54");
    expect(screen.getByText("5.4 m")).toBeInTheDocument(); // By applying the modified data of the props: {operation: "divide", operand: 10, unit: "m"}
  });
  it("Basic use with values in props", () => {
    props = {
      ...props,
      filter: {
        ...props.filter,
        values: {
          source: "source",
          values: [
            { paramValue: "1" },
            { paramValue: "2" },
            { paramValue: "3" },
          ],
        },
      },
    };
    render(
      <FilterContext.Provider value={mockFilterContext}>
        <Slider {...props} />
      </FilterContext.Provider>
    );
    const input = screen.getByRole("slider");
    expect(input).toBeInTheDocument();

    // Check all attributes
    expect(input).toHaveAttribute("min", "0");
    expect(input).toHaveAttribute("max", "2");
    expect(input).toHaveAttribute("step", "1");
    expect(input).toHaveAttribute("value", "-1");
  });
  it("Test with a value < min < max", () => {
    const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();
    props = {
      ...props,
      filter: {
        min: 20,
        max: 1000,
        interval: 10,
        defaultValue: 0,
        id: "id",
      },
    };
    render(
      <FilterContext.Provider value={mockFilterContext}>
        <Slider {...props} />
      </FilterContext.Provider>
    );
    expect(consoleWarnSpy).toHaveBeenCalledWith(
      `defaultValue (0) is invalid. It should be between 20 and 1000 and divisible by the interval (10). Using 20 instead.`
    );
    // clean
    consoleWarnSpy.mockRestore();
  });

  it("supports two-way range mode with manual min and max inputs", () => {
    const onChange = jest.fn();
    const minFilter = {
      id: "min_filter",
      filterName: "Value Range",
      paramName: "minValue",
      maxParamName: "maxValue",
      isRange: true,
      min: 1,
      max: 500,
      interval: 1,
      defaultValue: 5,
    };
    const maxFilter = {
      id: "max_filter",
      filterName: "Maximum Value",
      paramName: "maxValue",
      type: "hidden",
      defaultValue: null,
    };
    const rangeContext = {
      state: { min_filter: 5, max_filter: null },
      dispatch: jest.fn(),
    };

    render(
      <FilterContext.Provider value={rangeContext}>
        <Slider filter={minFilter} filters={[minFilter, maxFilter]} onChange={onChange} />
      </FilterContext.Provider>
    );

    const minInput = screen.getByLabelText("Value Range minimum input");
    const maxInput = screen.getByLabelText("Value Range maximum input");

    fireEvent.change(minInput, { target: { value: "60" } });
    fireEvent.keyDown(minInput, { key: "Enter" });
    expect(onChange).toHaveBeenCalledWith(minFilter, 60);

    fireEvent.change(maxInput, { target: { value: "250" } });
    fireEvent.blur(maxInput);
    expect(onChange).toHaveBeenCalledWith(maxFilter, 250);
  });

  it("falls back to actual visualisation data min/max when filter.min or filter.max is not provided", () => {
    const minFilter = {
      id: "min_filter",
      filterName: "Value Range",
      paramName: "minValue",
      maxParamName: "maxValue",
      isRange: true,
      interval: 1,
      defaultValue: 5,
      visualisations: ["Link Flows"],
    };
    const maxFilter = {
      id: "max_filter",
      filterName: "Maximum Value",
      paramName: "maxValue",
      type: "hidden",
      defaultValue: null,
    };
    const rangeContext = {
      state: { min_filter: 5, max_filter: null, scenario: "am" },
      dispatch: jest.fn(),
    };
    const mapContext = {
      state: {
        visualisations: {
          "Link Flows": {
            data: [
              { id: 1, value: 2.3 },
              { id: 2, value: 500 },
              { id: 3, value: 2000 },
            ],
          },
          "Other Vis": {
            data: [{ id: 4, value: 9999 }],
          },
        },
      },
      dispatch: jest.fn(),
    };

    const { rerender } = render(
      <MapContext.Provider value={mapContext}>
        <FilterContext.Provider value={rangeContext}>
          <Slider filter={minFilter} filters={[minFilter, maxFilter]} onChange={jest.fn()} />
        </FilterContext.Provider>
      </MapContext.Provider>
    );

    const minSlider = screen.getByLabelText("Value Range minimum");
    const maxSlider = screen.getByLabelText("Value Range maximum");
    expect(minSlider).toHaveAttribute("min", "2");
    expect(minSlider).toHaveAttribute("max", "2000");
    expect(maxSlider).toHaveAttribute("min", "2");
    expect(maxSlider).toHaveAttribute("max", "2000");
    expect(screen.getByLabelText("Value Range maximum input")).toHaveValue(2000);

    // When the range filter narrows the returned data, the track keeps the full observed range
    rerender(
      <MapContext.Provider
        value={{
          state: {
            visualisations: {
              "Link Flows": {
                data: [
                  { id: 1, value: 10 },
                  { id: 2, value: 290 },
                ],
              },
            },
          },
          dispatch: jest.fn(),
        }}
      >
        <FilterContext.Provider
          value={{ state: { min_filter: 10, max_filter: 300, scenario: "am" }, dispatch: jest.fn() }}
        >
          <Slider filter={minFilter} filters={[minFilter, maxFilter]} onChange={jest.fn()} />
        </FilterContext.Provider>
      </MapContext.Provider>
    );

    expect(screen.getByLabelText("Value Range maximum")).toHaveAttribute("max", "2000");
    expect(screen.getByLabelText("Value Range minimum")).toHaveAttribute("min", "2");

    // When a non-range filter changes, the observed range resets to the new dataset's bounds
    rerender(
      <MapContext.Provider
        value={{
          state: {
            visualisations: {
              "Link Flows": {
                data: [
                  { id: 1, value: 4 },
                  { id: 2, value: 850 },
                ],
              },
            },
          },
          dispatch: jest.fn(),
        }}
      >
        <FilterContext.Provider
          value={{ state: { min_filter: 5, max_filter: null, scenario: "ip" }, dispatch: jest.fn() }}
        >
          <Slider filter={minFilter} filters={[minFilter, maxFilter]} onChange={jest.fn()} />
        </FilterContext.Provider>
      </MapContext.Provider>
    );

    expect(screen.getByLabelText("Value Range minimum")).toHaveAttribute("min", "4");
    expect(screen.getByLabelText("Value Range maximum")).toHaveAttribute("max", "850");
  });

  it("prefers explicit filter.min and filter.max over visualisation data bounds", () => {
    const minFilter = {
      id: "min_filter",
      filterName: "Value Range",
      paramName: "minValue",
      maxParamName: "maxValue",
      isRange: true,
      min: 1,
      interval: 1,
      defaultValue: 5,
    };
    const maxFilter = {
      id: "max_filter",
      filterName: "Maximum Value",
      paramName: "maxValue",
      type: "hidden",
      defaultValue: null,
    };
    const rangeContext = {
      state: { min_filter: 5, max_filter: null },
      dispatch: jest.fn(),
    };
    const mapContext = {
      state: {
        visualisations: {
          "Link Flows": {
            data: [
              { id: 1, value: 10 },
              { id: 2, value: 2000 },
            ],
          },
        },
      },
      dispatch: jest.fn(),
    };

    const { rerender } = render(
      <MapContext.Provider value={mapContext}>
        <FilterContext.Provider value={rangeContext}>
          <Slider filter={minFilter} filters={[minFilter, maxFilter]} onChange={jest.fn()} />
        </FilterContext.Provider>
      </MapContext.Provider>
    );

    // filter.min (1) is used while missing filter.max falls back to data max (2000)
    expect(screen.getByLabelText("Value Range minimum")).toHaveAttribute("min", "1");
    expect(screen.getByLabelText("Value Range maximum")).toHaveAttribute("max", "2000");

    // When both filter.min and filter.max are provided, both take precedence over data
    rerender(
      <MapContext.Provider value={mapContext}>
        <FilterContext.Provider value={rangeContext}>
          <Slider
            filter={{ ...minFilter, min: 1, max: 500 }}
            filters={[minFilter, maxFilter]}
            onChange={jest.fn()}
          />
        </FilterContext.Provider>
      </MapContext.Provider>
    );

    expect(screen.getByLabelText("Value Range minimum")).toHaveAttribute("min", "1");
    expect(screen.getByLabelText("Value Range maximum")).toHaveAttribute("max", "500");
  });
});

describe("Range slider with the API's range metadata", () => {
  const minFilter = {
    id: "min_filter",
    filterName: "Value Range",
    paramName: "minValue",
    maxParamName: "maxValue",
    isRange: true,
    interval: 1,
    visualisations: ["Zone Connectors"],
  };
  const maxFilter = {
    id: "max_filter",
    filterName: "Maximum Value",
    paramName: "maxValue",
    type: "hidden",
    defaultValue: null,
  };

  const renderRange = ({ filter = minFilter, filterState, vis, onChange = jest.fn() }) => {
    const ui = (state, visualisation) => (
      <MapContext.Provider
        value={{ state: { visualisations: { "Zone Connectors": visualisation } }, dispatch: jest.fn() }}
      >
        <FilterContext.Provider value={{ state, dispatch: jest.fn() }}>
          <Slider filter={filter} filters={[filter, maxFilter]} onChange={onChange} />
        </FilterContext.Provider>
      </MapContext.Provider>
    );
    const result = render(ui(filterState, vis));
    return {
      onChange,
      rerenderWith: (state, visualisation) => result.rerender(ui(state, visualisation)),
    };
  };

  it("uses the metadata range, not the loaded data, and starts a continuous track at 0", () => {
    renderRange({
      filter: { ...minFilter, defaultValue: 5 },
      filterState: { min_filter: 5, max_filter: 500 },
      vis: {
        style: "line-continuous",
        data: [{ id: 1, value: 5 }, { id: 2, value: 480 }],
        responseMetadata: { minValue: 1, maxValue: 6000 },
      },
    });

    expect(screen.getByLabelText("Value Range minimum")).toHaveAttribute("min", "0");
    expect(screen.getByLabelText("Value Range maximum")).toHaveAttribute("max", "6000");
    expect(screen.getByLabelText("Value Range minimum input")).toHaveValue(5);
    expect(screen.getByLabelText("Value Range maximum input")).toHaveValue(500);
  });

  it("starts a diverging track at the data minimum when there is no default", () => {
    const { onChange } = renderRange({
      filterState: { max_filter: null },
      vis: {
        style: "line-diverging",
        data: [{ id: 1, value: -3200 }, { id: 2, value: 900 }],
        responseMetadata: { minValue: -3200, maxValue: 900 },
      },
    });

    expect(screen.getByLabelText("Value Range minimum")).toHaveAttribute("min", "-3200");
    expect(screen.getByLabelText("Value Range minimum input")).toHaveValue(-3200);
    expect(screen.getByLabelText("Value Range maximum input")).toHaveValue(900);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("keeps a selection still inside the new range and moves only the end outside it", () => {
    const filter = { ...minFilter, defaultValue: 5 };
    const { onChange, rerenderWith } = renderRange({
      filter,
      filterState: { min_filter: 100, max_filter: 400, scenario: "am" },
      vis: { style: "line-diverging", data: [], responseMetadata: { minValue: 10, maxValue: 5000 } },
    });

    rerenderWith(
      { min_filter: 100, max_filter: 400, scenario: "ip" },
      { style: "line-diverging", data: [], responseMetadata: { minValue: 50, maxValue: 500 } }
    );
    expect(onChange).not.toHaveBeenCalled();

    rerenderWith(
      { min_filter: 100, max_filter: 400, scenario: "pm" },
      { style: "line-diverging", data: [], responseMetadata: { minValue: 200, maxValue: 550 } }
    );
    expect(onChange).toHaveBeenCalledWith(filter, 200);
    expect(onChange).not.toHaveBeenCalledWith(maxFilter, expect.anything());
  });

  it("follows a smaller range after another filter changes and moves a max past its end to the end", () => {
    const { onChange, rerenderWith } = renderRange({
      filter: { ...minFilter, defaultValue: 5 },
      filterState: { min_filter: 5, max_filter: 5500, scenario: "am" },
      vis: { style: "line-continuous", data: [], responseMetadata: { minValue: 1, maxValue: 6000 } },
    });
    expect(onChange).not.toHaveBeenCalled();

    rerenderWith(
      { min_filter: 5, max_filter: 5500, scenario: "ip" },
      { style: "line-continuous", data: [], responseMetadata: { minValue: 1, maxValue: 5000 } }
    );

    expect(screen.getByLabelText("Value Range maximum")).toHaveAttribute("max", "5000");
    expect(onChange).toHaveBeenCalledWith(maxFilter, 5000);
    expect(onChange).not.toHaveBeenCalledWith(expect.objectContaining({ id: "min_filter" }), expect.anything());
  });

  it("moves a min below the new range up to its start", () => {
    const { onChange } = renderRange({
      filterState: { min_filter: -500, max_filter: null },
      vis: { style: "line-diverging", data: [], responseMetadata: { minValue: -300, maxValue: 800 } },
    });

    expect(onChange).toHaveBeenCalledWith(minFilter, -300);
  });

  it("resets a selection that falls wholly outside the new range", () => {
    const filter = { ...minFilter, defaultValue: 5 };
    const { onChange } = renderRange({
      filter,
      filterState: { min_filter: 5500, max_filter: 5800 },
      vis: { style: "line-continuous", data: [], responseMetadata: { minValue: 1, maxValue: 5000 } },
    });

    expect(onChange).toHaveBeenCalledWith(filter, 5);
    expect(onChange).toHaveBeenCalledWith(maxFilter, null);
  });

  it("combines the range of both sides on a side-by-side page", () => {
    render(
      <MapContext.Provider
        value={{
          state: {
            visualisations: {},
            leftVisualisations: {
              "Zone Connectors": { style: "line-continuous", data: [], responseMetadata: { minValue: 2, maxValue: 3000 } },
            },
            rightVisualisations: {
              "Zone Connectors": { style: "line-continuous", data: [], responseMetadata: { minValue: 1, maxValue: 7000 } },
            },
          },
          dispatch: jest.fn(),
        }}
      >
        <FilterContext.Provider value={{ state: { min_filter: 5, max_filter: null }, dispatch: jest.fn() }}>
          <Slider filter={{ ...minFilter, defaultValue: 5 }} filters={[minFilter, maxFilter]} onChange={jest.fn()} />
        </FilterContext.Provider>
      </MapContext.Provider>
    );

    expect(screen.getByLabelText("Value Range maximum")).toHaveAttribute("max", "7000");
  });
});
