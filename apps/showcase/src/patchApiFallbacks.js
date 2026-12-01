import {
  fallbackNetworkSchematics,
  fallbackSwagger,
  fallbackZones,
} from "./fixtures/fallbackData";

const cloneData = (value) => JSON.parse(JSON.stringify(value));

const isMatchingGenericDatasetPath = (subPath = "") => {
  const normalised = String(subPath).toLowerCase();
  return normalised.startsWith("/api/getgenericdataset");
};

const isMatchingZonesPath = (subPath = "") => {
  const normalised = String(subPath).toLowerCase();
  return normalised === "/api/zones" || normalised.startsWith("/api/zones?");
};

export const patchApiFallbacks = (api) => {
  if (!api?.baseService || !api?.metadataService) {
    return;
  }

  const originalGetSwaggerFile = api.metadataService.getSwaggerFile.bind(api.metadataService);
  api.metadataService.getSwaggerFile = async () => {
    try {
      return await originalGetSwaggerFile();
    } catch (error) {
      console.warn("[showcase] Falling back to local Swagger fixture.", error);
      return cloneData(fallbackSwagger);
    }
  };

  const originalGet = api.baseService.get.bind(api.baseService);
  api.baseService.get = async (subPath = "", options = {}) => {
    try {
      return await originalGet(subPath, options);
    } catch (error) {
      if (isMatchingZonesPath(subPath)) {
        console.warn("[showcase] Using fallback zones dataset.", error);
        return cloneData(fallbackZones);
      }

      if (isMatchingGenericDatasetPath(subPath)) {
        console.warn("[showcase] Using fallback generic dataset.", error);
        return cloneData(fallbackNetworkSchematics);
      }

      throw error;
    }
  };

  const originalPost = api.baseService.post.bind(api.baseService);
  api.baseService.post = async (subPath = "", data, options = {}) => {
    try {
      return await originalPost(subPath, data, options);
    } catch (error) {
      if (String(subPath).toLowerCase() === "/api/showcase/form-submission") {
        console.warn("[showcase] Using fallback form submit response.", error);
        return {
          success: true,
          message: "Submitted to local fallback handler.",
        };
      }

      throw error;
    }
  };
};
