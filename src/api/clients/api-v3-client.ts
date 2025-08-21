import axios from "axios";
import config from "@/config";

export const apiV3Client = axios.create({
  baseURL: config.apiV3Url,
});
