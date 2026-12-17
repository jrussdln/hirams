import api from "../axios.js";

export const ReportAPI = {
  // Management → Reports → Sales → Top Grossing
  getTopGrossingClients: () => api.get("reports/top-grossing-clients"),
};

export default ReportAPI;
