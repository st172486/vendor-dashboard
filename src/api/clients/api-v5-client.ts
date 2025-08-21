import axios from "axios";
import config from "@/config";

export const apiV5Client = axios.create({
  baseURL: config.apiV5Url,
});
