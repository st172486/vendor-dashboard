import axios from "axios";
import config from "@/config";

export const apiV1Client = axios.create({
  baseURL: config.apiV1Url,
});
