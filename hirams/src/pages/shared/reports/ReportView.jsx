import React from "react";
import PageLayout from "../../../components/layouts/page/content-page";
import useReport from "./useReport";
import SalesReportPanel, {
  REPORT_TITLE,
  REPORT_SUBTITLE,
} from "./components/SalesReportPanel";

/**
 * Reports page. All data logic lives in useReport(); this component only
 * wires it into the presentational SalesReportPanel.
 */
function ReportView() {
  const report = useReport();

  return (
    <PageLayout title={REPORT_TITLE} subtitle={REPORT_SUBTITLE}>
      <SalesReportPanel {...report} />
    </PageLayout>
  );
}

export default ReportView;
