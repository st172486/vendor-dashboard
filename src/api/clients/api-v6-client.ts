import axios from "axios";
import config from "@/config";

export const apiV6Client = axios.create({
  baseURL: config.apiV6Url,
});
