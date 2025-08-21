import axios from "axios";
import config from "@/config";

export const apiV4Client = axios.create({
  baseURL: config.apiV4Url,
});
