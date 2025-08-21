import axios from "axios";
import config from "@/config";

export const apiV2Client = axios.create({
  baseURL: config.apiV2Url,
});
