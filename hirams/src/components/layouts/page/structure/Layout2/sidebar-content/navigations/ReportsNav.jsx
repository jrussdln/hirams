import React from "react";
import { useNavigate, useLocation } from "react-router-dom";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import SidebarItem from "../../sidebar/SidebarItem";
import SidebarSubmenu from "../../sidebar/SidebarSubmenu";
import useMapping from "../../../../../../../hooks/useMapping";

/**
 * Management-only Reports section. The "REPORTS" group header is rendered by
 * SidebarContent; this component supplies the rows beneath it, styled exactly
 * like Vouchers → Active:
 *   [icon] Sales (report_items)  →  Top Grossing (sales_sub_items)
 * No counts are rendered — this section is static.
 */
const ReportsNavSection = ({ collapsed, forceExpanded, onItemClick }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    reportItems,
    salesSubItems,
    loading: mappingLoading,
  } = useMapping();

  const reportEntries = Object.entries(reportItems || {});
  const salesSubEntries = Object.entries(salesSubItems || {});
  const isOnPage = location.pathname === "/reports";

  if (mappingLoading) return null;

  const handleSelect = (code, subCode) => {
    navigate("/reports", {
      state: { reportCode: code, salesSubCode: subCode },
    });
    onItemClick?.();
  };

  return (
    <div className="flex flex-col w-full">
      {reportEntries.map(([code, label]) => (
        <SidebarItem
          key={code}
          icon={<ReceiptLongIcon fontSize="small" />}
          label={label}
          autoOpen={isOnPage}
          collapsed={collapsed}
          forceExpanded={forceExpanded}
        >
          {salesSubEntries.map(([subCode, subLabel]) => (
            <SidebarSubmenu
              key={subCode}
              label={subLabel}
              active={isOnPage}
              onClick={() => handleSelect(code, subCode)}
            />
          ))}
        </SidebarItem>
      ))}
    </div>
  );
};

export default ReportsNavSection;
