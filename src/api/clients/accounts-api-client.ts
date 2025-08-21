import axios from "axios";
import config from "@/config";

export const accountsApiClient = axios.create({
  baseURL: config.urls.accountsClient,
});
