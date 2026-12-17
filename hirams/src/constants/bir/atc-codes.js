/**
 * BIR Alphanumeric Tax Codes (ATC) — SCHEDULES OF ALPHANUMERIC TAX CODES.
 *
 * Each entry maps an ATC code to its official description. The schedule is
 * organised into three groups:
 *   A. WI / WC — Income payments subject to Expanded Withholding Tax
 *      (WI = Individual payee, WC = Corporation payee)
 *   B. WB / WV — Money payments subject to Withholding of Business Tax
 *      (government or private payor, depending on the entry)
 *   C. WB — Money payments subject to Withholding of Business Tax by
 *      Government Payor only
 *
 * Aliases are provided per group so callers can do
 * `ATC.GROUP_A[code].description` (or `.name` / `.label` / `.desc`) without
 * depending on one exact property name.
 */

const entry = (code, description, extra = {}) => ({
  code,
  name: description,
  label: description,
  desc: description,
  description,
  ...extra,
});

// ── A. Income Payments subject to Expanded Withholding Tax ──────────────────
// Paired WI (individual) / WC (corporation) codes for the same payment type
// are kept adjacent, following the official schedule order.

const GROUP_A = {
  // Professional services — gross income thresholds
  WI010: entry(
    "WI010",
    "Professional (Lawyers, CPAs, Engineers, etc.) — If gross income for the current year did not exceed P 3M (Individual)",
    { payeeType: "Individual", category: "Professional fees", grossIncomeThreshold: "≤ P 3M", rate: "10%" }
  ),
  WI011: entry(
    "WI011",
    "Professional (Lawyers, CPAs, Engineers, etc.) — If gross income is more than P 3M or VAT Registered regardless of amount (Individual)",
    { payeeType: "Individual", category: "Professional fees", grossIncomeThreshold: "> P 3M or VAT registered", rate: "15%" }
  ),
  WC010: entry(
    "WC010",
    "Professional (Lawyers, CPAs, Engineers, etc.) — If gross income for the current year did not exceed P 720,000 (Corporation)",
    { payeeType: "Corporation", category: "Professional fees", grossIncomeThreshold: "≤ P 720,000", rate: "5%" }
  ),
  WC011: entry(
    "WC011",
    "Professional (Lawyers, CPAs, Engineers, etc.) — If gross income exceeds P 720,000 (Corporation)",
    { payeeType: "Corporation", category: "Professional fees", grossIncomeThreshold: "> P 720,000", rate: "10%" }
  ),

  // Professional entertainers
  WI020: entry(
    "WI020",
    "Professional entertainers such as, but not limited to actors and actresses, singers, lyricist, composers, emcees — If gross income for the current year did not exceed P 3M (Individual)",
    { payeeType: "Individual", category: "Professional entertainers", grossIncomeThreshold: "≤ P 3M", rate: "10%" }
  ),
  WI021: entry(
    "WI021",
    "Professional entertainers such as, but not limited to actors and actresses, singers, lyricist, composers, emcees — If gross income is more than P 3M or VAT Registered regardless of amount (Individual)",
    { payeeType: "Individual", category: "Professional entertainers", grossIncomeThreshold: "> P 3M or VAT registered", rate: "15%" }
  ),
  WC020: entry(
    "WC020",
    "Professional entertainers such as, but not limited to actors and actresses, singers, lyricists, composers, emcees — If gross income for the current year did not exceed P 720,000 (Corporation)",
    { payeeType: "Corporation", category: "Professional entertainers", grossIncomeThreshold: "≤ P 720,000", rate: "5%" }
  ),
  WC021: entry(
    "WC021",
    "Professional entertainers such as, but not limited to actors and actresses, singers, lyricists, composers, emcees — If gross income exceeds P 720,000 (Corporation)",
    { payeeType: "Corporation", category: "Professional entertainers", grossIncomeThreshold: "> P 720,000", rate: "10%" }
  ),

  // Professional athletes
  WI030: entry(
    "WI030",
    "Professional athletes including basketball players, pelotaris and jockeys — If gross income for the current year did not exceed P 3M (Individual)",
    { payeeType: "Individual", category: "Professional athletes", grossIncomeThreshold: "≤ P 3M", rate: "10%" }
  ),
  WI031: entry(
    "WI031",
    "Professional athletes including basketball players, pelotaris and jockeys — If gross income is more than P 3M or VAT Registered regardless of amount (Individual)",
    { payeeType: "Individual", category: "Professional athletes", grossIncomeThreshold: "> P 3M or VAT registered", rate: "15%" }
  ),
  WC030: entry(
    "WC030",
    "Professional athletes including basketball players, pelotaris and jockeys — If gross income for the current year did not exceed P 720,000 (Corporation)",
    { payeeType: "Corporation", category: "Professional athletes", grossIncomeThreshold: "≤ P 720,000", rate: "5%" }
  ),
  WC031: entry(
    "WC031",
    "Professional athletes including basketball players, pelotaris and jockeys — If gross income exceeds P 720,000 (Corporation)",
    { payeeType: "Corporation", category: "Professional athletes", grossIncomeThreshold: "> P 720,000", rate: "10%" }
  ),

  // Directors and producers
  WI040: entry(
    "WI040",
    "All directors and producers involved in movies, stage, radio, television and musical productions — If gross income for the current year did not exceed P 3M (Individual)",
    { payeeType: "Individual", category: "Directors and producers", grossIncomeThreshold: "≤ P 3M", rate: "10%" }
  ),
  WI041: entry(
    "WI041",
    "All directors and producers involved in movies, stage, radio, television and musical productions — If gross income is more than P 3M or VAT Registered regardless of amount (Individual)",
    { payeeType: "Individual", category: "Directors and producers", grossIncomeThreshold: "> P 3M or VAT registered", rate: "15%" }
  ),
  WC040: entry(
    "WC040",
    "All directors and producers involved in movies, stage, radio, television and musical productions — If gross income for the current year did not exceed P 720,000 (Corporation)",
    { payeeType: "Corporation", category: "Directors and producers", grossIncomeThreshold: "≤ P 720,000", rate: "5%" }
  ),
  WC041: entry(
    "WC041",
    "All directors and producers involved in movies, stage, radio, television and musical productions — If gross income exceeds P 720,000 (Corporation)",
    { payeeType: "Corporation", category: "Directors and producers", grossIncomeThreshold: "> P 720,000", rate: "10%" }
  ),

  // Management and technical consultants
  WI050: entry(
    "WI050",
    "Management and technical consultants — If gross income for the current year did not exceed P 3M (Individual)",
    { payeeType: "Individual", category: "Management and technical consultants", grossIncomeThreshold: "≤ P 3M", rate: "10%" }
  ),
  WI051: entry(
    "WI051",
    "Management and technical consultants — If gross income is more than P 3M or VAT Registered regardless of amount (Individual)",
    { payeeType: "Individual", category: "Management and technical consultants", grossIncomeThreshold: "> P 3M or VAT registered", rate: "15%" }
  ),
  WC050: entry(
    "WC050",
    "Management and technical consultants — If gross income for the current year did not exceed P 720,000 (Corporation)",
    { payeeType: "Corporation", category: "Management and technical consultants", grossIncomeThreshold: "≤ P 720,000", rate: "5%" }
  ),
  WC051: entry(
    "WC051",
    "Management and technical consultants — If gross income exceeds P 720,000 (Corporation)",
    { payeeType: "Corporation", category: "Management and technical consultants", grossIncomeThreshold: "> P 720,000", rate: "10%" }
  ),

  // Business and bookkeeping agents and agencies
  WI060: entry(
    "WI060",
    "Business and bookkeeping agents and agencies — If gross income for the current year did not exceed P 3M (Individual)",
    { payeeType: "Individual", category: "Business and bookkeeping agents and agencies", grossIncomeThreshold: "≤ P 3M", rate: "10%" }
  ),
  WI061: entry(
    "WI061",
    "Business and bookkeeping agents and agencies — If gross income is more than P 3M or VAT Registered regardless of amount (Individual)",
    { payeeType: "Individual", category: "Business and bookkeeping agents and agencies", grossIncomeThreshold: "> P 3M or VAT registered", rate: "15%" }
  ),
  WC060: entry(
    "WC060",
    "Business and bookkeeping agents and agencies — If gross income for the current year did not exceed P 720,000 (Corporation)",
    { payeeType: "Corporation", category: "Business and bookkeeping agents and agencies", grossIncomeThreshold: "≤ P 720,000", rate: "5%" }
  ),
  WC061: entry(
    "WC061",
    "Business and bookkeeping agents and agencies — If gross income exceeds P 720,000 (Corporation)",
    { payeeType: "Corporation", category: "Business and bookkeeping agents and agencies", grossIncomeThreshold: "> P 720,000", rate: "10%" }
  ),

  // Insurance agents and insurance adjusters
  WI070: entry(
    "WI070",
    "Insurance agents and insurance adjusters — If gross income for the current year did not exceed P 3M (Individual)",
    { payeeType: "Individual", category: "Insurance agents and insurance adjusters", grossIncomeThreshold: "≤ P 3M", rate: "10%" }
  ),
  WI071: entry(
    "WI071",
    "Insurance agents and insurance adjusters — If gross income is more than P 3M or VAT Registered regardless of amount (Individual)",
    { payeeType: "Individual", category: "Insurance agents and insurance adjusters", grossIncomeThreshold: "> P 3M or VAT registered", rate: "15%" }
  ),
  WC070: entry(
    "WC070",
    "Insurance agents and insurance adjusters — If gross income for the current year did not exceed P 720,000 (Corporation)",
    { payeeType: "Corporation", category: "Insurance agents and insurance adjusters", grossIncomeThreshold: "≤ P 720,000", rate: "5%" }
  ),
  WC071: entry(
    "WC071",
    "Insurance agents and insurance adjusters — If gross income exceeds P 720,000 (Corporation)",
    { payeeType: "Corporation", category: "Insurance agents and insurance adjusters", grossIncomeThreshold: "> P 720,000", rate: "10%" }
  ),

  // Other recipients of talent fees
  WI080: entry(
    "WI080",
    "Other recipients of talent fees — If gross income for the current year did not exceed P 3M (Individual)",
    { payeeType: "Individual", category: "Talent fees", grossIncomeThreshold: "≤ P 3M", rate: "10%" }
  ),
  WI081: entry(
    "WI081",
    "Other recipients of talent fees — If gross income is more than P 3M or VAT Registered regardless of amount (Individual)",
    { payeeType: "Individual", category: "Talent fees", grossIncomeThreshold: "> P 3M or VAT registered", rate: "15%" }
  ),
  WC080: entry(
    "WC080",
    "Other recipients of talent fees — If gross income for the current year did not exceed P 720,000 (Corporation)",
    { payeeType: "Corporation", category: "Talent fees", grossIncomeThreshold: "≤ P 720,000", rate: "5%" }
  ),
  WC081: entry(
    "WC081",
    "Other recipients of talent fees — If gross income exceeds P 720,000 (Corporation)",
    { payeeType: "Corporation", category: "Talent fees", grossIncomeThreshold: "> P 720,000", rate: "10%" }
  ),

  // Directors' fees (non-employee directors)
  WI090: entry(
    "WI090",
    "Fees of directors who are not employees of the company — If gross income for the current year did not exceed P 3M (Individual)",
    { payeeType: "Individual", category: "Directors' fees", grossIncomeThreshold: "≤ P 3M", rate: "10%" }
  ),
  WI091: entry(
    "WI091",
    "Fees of directors who are not employees of the company — If gross income is more than P 3M or VAT Registered regardless of amount (Individual)",
    { payeeType: "Individual", category: "Directors' fees", grossIncomeThreshold: "> P 3M or VAT registered", rate: "15%" }
  ),

  // Rentals
  WI100: entry(
    "WI100",
    "Rentals: On gross rental or lease for the continued use or possession of personal property in excess of Ten thousand pesos (P 10,000) annually and real property used in business which the payor or obligor has not taken title or is not taking title, or in which has no equity; poles, satellites, transmission facilities and billboards (Individual)",
    { payeeType: "Individual", category: "Rentals", rate: "10%" }
  ),
  WC100: entry(
    "WC100",
    "Rentals: On gross rental or lease for the continued use or possession of personal property in excess of Ten thousand pesos (P 10,000) annually and real property used in business which the payor or obligor has not taken title or is not taking title, or in which has no equity; poles, satellites, transmission facilities and billboards (Corporation)",
    { payeeType: "Corporation", category: "Rentals", rate: "5%" }
  ),

  // Cinematographic film rentals
  WI110: entry(
    "WI110",
    "Cinematographic film rentals and other payments to resident individuals (Individual)",
    { payeeType: "Individual", category: "Cinematographic film rentals" }
  ),
  WC110: entry(
    "WC110",
    "Cinematographic film rentals and other payments to corporate cinematographic film owners, lessors or distributors (Corporation)",
    { payeeType: "Corporation", category: "Cinematographic film rentals" }
  ),

  // Contractors / estates and trusts
  WI120: entry(
    "WI120",
    "Income payments to certain contractors (Individual)",
    { payeeType: "Individual", category: "Contractors" }
  ),
  WC120: entry(
    "WC120",
    "Income payments to certain contractors (Corporation)",
    { payeeType: "Corporation", category: "Contractors" }
  ),
  WI130: entry(
    "WI130",
    "Income distribution to the beneficiaries of estates and trusts (Individual)",
    { payeeType: "Individual", category: "Estates and trusts" }
  ),

  // Brokers / RESPs — gross income thresholds
  WI139: entry(
    "WI139",
    "Gross commissions or service fees of customs, insurance, stock, immigration and commercial brokers, fees of agents of professional entertainers and real estate service Practitioners (RESPs), (i.e. real estate consultants, real estate appraisers and real estate brokers) — If gross income for the current year did not exceed P 3M (Individual)",
    { payeeType: "Individual", category: "Brokers / RESPs", grossIncomeThreshold: "≤ P 3M", rate: "10%" }
  ),
  WI140: entry(
    "WI140",
    "Gross commissions or service fees of customs, insurance, stock, immigration and commercial brokers, fees of agents of professional entertainers and real estate service Practitioners (RESPs), (i.e. real estate consultants, real estate appraisers and real estate brokers) — If gross income is more than P 3M or VAT Registered regardless of amount (Individual)",
    { payeeType: "Individual", category: "Brokers / RESPs", grossIncomeThreshold: "> P 3M or VAT registered", rate: "15%" }
  ),
  WC139: entry(
    "WC139",
    "Gross commissions or service fees of customs, insurance, stock, immigration and commercial brokers, fees of agents of professional entertainers and real estate service Practitioners (RESPs), (i.e. real estate consultants, real estate appraisers and real estate brokers) — If gross income for the current year did not exceed P 720,000 (Corporation)",
    { payeeType: "Corporation", category: "Brokers / RESPs", grossIncomeThreshold: "≤ P 720,000", rate: "5%" }
  ),
  WC140: entry(
    "WC140",
    "Gross commissions or service fees of customs, insurance, stock, immigration and commercial brokers, fees of agents of professional entertainers and real estate service Practitioners (RESPs), (i.e. real estate consultants, real estate appraisers and real estate brokers) — If gross income exceeds P 720,000 (Corporation)",
    { payeeType: "Corporation", category: "Brokers / RESPs", grossIncomeThreshold: "> P 720,000", rate: "10%" }
  ),

  // Medical practitioners' professional fees
  WI150: entry(
    "WI150",
    "Professional fees paid to medical practitioners (includes doctors of medicine, doctors of veterinary science & dentists) by hospitals & clinics or paid directly by Health Maintenance Organizations (HMOs) and/or similar establishments — If gross income is more than P 3M or VAT Registered regardless of amount (Individual)",
    { payeeType: "Individual", category: "Medical practitioners' fees", grossIncomeThreshold: "> P 3M or VAT registered", rate: "15%" }
  ),
  WI151: entry(
    "WI151",
    "Professional fees paid to medical practitioners (includes doctors of medicine, doctors of veterinary science & dentists) by hospitals & clinics or paid directly by Health Maintenance Organizations (HMOs) and/or similar establishments — If gross income for the current year did not exceed P 3M (Individual)",
    { payeeType: "Individual", category: "Medical practitioners' fees", grossIncomeThreshold: "≤ P 3M", rate: "10%" }
  ),
  WC150: entry(
    "WC150",
    "Professional fees paid to medical practitioners (includes doctors of medicine, doctors of veterinary science & dentists) by hospitals & clinics or paid directly by Health Maintenance Organizations (HMOs) and/or similar establishments — If gross income exceeds P 720,000 (Corporation)",
    { payeeType: "Corporation", category: "Medical practitioners' fees", grossIncomeThreshold: "> P 720,000", rate: "10%" }
  ),
  WC151: entry(
    "WC151",
    "Professional fees paid to medical practitioners (includes doctors of medicine, doctors of veterinary science & dentists) by hospitals & clinics or paid directly by Health Maintenance Organizations (HMOs) and/or similar establishments — If gross income for the current year did not exceed P 720,000 (Corporation)",
    { payeeType: "Corporation", category: "Medical practitioners' fees", grossIncomeThreshold: "≤ P 720,000", rate: "5%" }
  ),

  // General Professional Partnerships (GPPs)
  WI152: entry(
    "WI152",
    "Payment by the General Professional Partnerships (GPPs) to its partners — If gross income for the current year did not exceed P 720,000 (Individual)",
    { payeeType: "Individual", category: "GPP partners (individual)", grossIncomeThreshold: "≤ P 720,000" }
  ),
  WI153: entry(
    "WI153",
    "Payment by the General Professional Partnerships (GPPs) to its partners — If gross income exceeds P 720,000 (Individual)",
    { payeeType: "Individual", category: "GPP partners (individual)", grossIncomeThreshold: "> P 720,000" }
  ),

  // Credit card companies
  WI156: entry(
    "WI156",
    "Income payments made by credit card companies (Individual)",
    { payeeType: "Individual", category: "Credit card companies" }
  ),
  WC156: entry(
    "WC156",
    "Income payments made by credit card companies (Corporation)",
    { payeeType: "Corporation", category: "Credit card companies" }
  ),

  // Government / GOCC suppliers
  WI157: entry(
    "WI157",
    "Income payments made by the government and government-owned and controlled corporations (GOCCs) to its local/resident suppliers of services other than those covered by other rates of withholding tax (Individual)",
    { payeeType: "Individual", category: "Government suppliers — services" }
  ),
  WC157: entry(
    "WC157",
    "Income payments made by the government and government-owned and controlled corporations (GOCCs) to its local/resident suppliers of services other than those covered by other rates of withholding tax (Corporation)",
    { payeeType: "Corporation", category: "Government suppliers — services" }
  ),
  WI158: entry(
    "WI158",
    "Income payment made by top withholding agents to their local/resident supplier of goods other than those covered by other rates of withholding tax (Individual)",
    { payeeType: "Individual", category: "Top withholding agents — goods" }
  ),
  WC158: entry(
    "WC158",
    "Income payment made by top withholding agents to their local/resident supplier of goods other than those covered by other rates of withholding tax (Corporation)",
    { payeeType: "Corporation", category: "Top withholding agents — goods" }
  ),
  WI159: entry(
    "WI159",
    "Additional income payments to government personnel from importers, shipping and airline companies or their agents for overtime services (Individual)",
    { payeeType: "Individual", category: "Government personnel — overtime" }
  ),
  WI160: entry(
    "WI160",
    "Income payment made by top withholding agents to their local/resident supplier of services other than those covered by other rates of withholding tax (Individual)",
    { payeeType: "Individual", category: "Top withholding agents — services" }
  ),
  WC160: entry(
    "WC160",
    "Income payment made by top withholding agents to their local/resident supplier of services other than those covered by other rates of withholding tax (Corporation)",
    { payeeType: "Corporation", category: "Top withholding agents — services" }
  ),

  // Commissions / rebates to sales representatives and marketing agents
  WI515: entry(
    "WI515",
    "Commissions, rebates, discounts and other similar considerations paid/granted to independent and/or exclusive sales representatives and marketing agents and sub-agents of companies, including multi-level marketing companies — If gross income for the current year did not exceed P 3M (Individual)",
    { payeeType: "Individual", category: "Sales representatives / marketing agents", grossIncomeThreshold: "≤ P 3M", rate: "10%" }
  ),
  WI516: entry(
    "WI516",
    "Commissions, rebates, discounts and other similar considerations paid/granted to independent and/or exclusive sales representatives and marketing agents and sub-agents of companies, including multi-level marketing companies — If gross income is more than P 3M or VAT Registered regardless of amount (Individual)",
    { payeeType: "Individual", category: "Sales representatives / marketing agents", grossIncomeThreshold: "> P 3M or VAT registered", rate: "15%" }
  ),
  WC515: entry(
    "WC515",
    "Commissions, rebates, discounts and other similar considerations paid/ granted to independent and/or exclusive sales representatives and marketing agents and sub-agents of companies, including multi-level marketing companies — If gross income for the current year did not exceed P 720,000 (Corporation)",
    { payeeType: "Corporation", category: "Sales representatives / marketing agents", grossIncomeThreshold: "≤ P 720,000", rate: "5%" }
  ),
  WC516: entry(
    "WC516",
    "Commissions, rebates, discounts and other similar considerations paid/ granted to independent and/or exclusive sales representatives and marketing agents and sub-agents of companies, including multi-level marketing companies — If gross income exceeds P 720,000 (Corporation)",
    { payeeType: "Corporation", category: "Sales representatives / marketing agents", grossIncomeThreshold: "> P 720,000", rate: "10%" }
  ),

  // Funeral parlors / pre-need companies / tolling
  WI530: entry(
    "WI530",
    "Gross payments to embalmers by funeral parlors (Individual)",
    { payeeType: "Individual", category: "Funeral parlors" }
  ),
  WI535: entry(
    "WI535",
    "Payments made by pre-need companies to funeral parlors (Individual)",
    { payeeType: "Individual", category: "Pre-need companies" }
  ),
  WC535: entry(
    "WC535",
    "Payments made by pre-need companies to funeral parlors (Corporation)",
    { payeeType: "Corporation", category: "Pre-need companies" }
  ),
  WI540: entry(
    "WI540",
    "Tolling fees paid to refineries (Individual)",
    { payeeType: "Individual", category: "Tolling fees" }
  ),
  WC540: entry(
    "WC540",
    "Tolling fees paid to refineries (Corporation)",
    { payeeType: "Corporation", category: "Tolling fees" }
  ),

  // Sale of real property (ordinary asset)
  WI555: entry(
    "WI555",
    "Sale of Real Property (Ordinary Asset) — 1.50% (Individual)",
    { payeeType: "Individual", category: "Sale of real property", rate: "1.50%" }
  ),
  WC555: entry(
    "WC555",
    "Sale of Real Property (Ordinary Asset) — 1.50% (Corporation)",
    { payeeType: "Corporation", category: "Sale of real property", rate: "1.50%" }
  ),
  WI556: entry(
    "WI556",
    "Sale of Real Property (Ordinary Asset) — 3% (Individual)",
    { payeeType: "Individual", category: "Sale of real property", rate: "3%" }
  ),
  WC556: entry(
    "WC556",
    "Sale of Real Property (Ordinary Asset) — 3% (Corporation)",
    { payeeType: "Corporation", category: "Sale of real property", rate: "3%" }
  ),
  WI557: entry(
    "WI557",
    "Sale of Real Property (Ordinary Asset) — 5% (Individual)",
    { payeeType: "Individual", category: "Sale of real property", rate: "5%" }
  ),
  WC557: entry(
    "WC557",
    "Sale of Real Property (Ordinary Asset) — 5% (Corporation)",
    { payeeType: "Corporation", category: "Sale of real property", rate: "5%" }
  ),
  WI558: entry(
    "WI558",
    "Sale of Real Property (Ordinary Asset) — 6% (Individual)",
    { payeeType: "Individual", category: "Sale of real property", rate: "6%" }
  ),
  WC558: entry(
    "WC558",
    "Sale of Real Property (Ordinary Asset) — 6% (Corporation)",
    { payeeType: "Corporation", category: "Sale of real property", rate: "6%" }
  ),

  // Agricultural products / minerals
  WI610: entry(
    "WI610",
    "Income payments made to suppliers of agricultural products in excess of cumulative amount of P 300,000 within the same taxable year (Individual)",
    { payeeType: "Individual", category: "Agricultural products", threshold: "Cumulative > P 300,000" }
  ),
  WC610: entry(
    "WC610",
    "Income payments made to suppliers of agricultural products in excess of cumulative amount of P 300,000 within the same taxable year (Corporation)",
    { payeeType: "Corporation", category: "Agricultural products", threshold: "Cumulative > P 300,000" }
  ),
  WI630: entry(
    "WI630",
    "Income payments on purchases of minerals, mineral products and quarry resources such as but not limited to silver, gold, marble, granite, gravel, sand, boulders and other mineral products except purchases by Bangko Sentral ng Pilipinas (Individual)",
    { payeeType: "Individual", category: "Minerals / quarry products" }
  ),
  WC630: entry(
    "WC630",
    "Income payments on purchases of minerals, mineral products and quarry resources such as but not limited to silver, gold, marble, granite, gravel, sand, boulders and other mineral products except purchases by Bangko Sentral ng Pilipinas (Corporation)",
    { payeeType: "Corporation", category: "Minerals / quarry products" }
  ),
  WI632: entry(
    "WI632",
    "Income payments on purchases of minerals, mineral products and quarry resources by Bangko Sentral ng Pilipinas (BSP) from gold miners/suppliers under PD 1899, as amended by RA No. 7076 (Individual)",
    { payeeType: "Individual", category: "Minerals / quarry products (BSP)" }
  ),
  WC632: entry(
    "WC632",
    "Income payments on purchases of minerals, mineral products and quarry resources by Bangko Sentral ng Pilipinas (BSP) from gold miners/suppliers under PD 1899, as amended by RA No. 7076 (Corporation)",
    { payeeType: "Corporation", category: "Minerals / quarry products (BSP)" }
  ),

  // Government / GOCC goods suppliers
  WI640: entry(
    "WI640",
    "Income payments made by the government and government-owned and controlled corporations (GOCCs) to its local/resident suppliers of goods other than those covered by other rates of withholding tax (Individual)",
    { payeeType: "Individual", category: "Government suppliers — goods" }
  ),
  WC640: entry(
    "WC640",
    "Income payments made by the government and government-owned and controlled corporations (GOCCs) to its local/resident suppliers of goods other than those covered by other rates of withholding tax (Corporation)",
    { payeeType: "Corporation", category: "Government suppliers — goods" }
  ),

  // MERALCO refunds / meter deposit interest
  WI650: entry(
    "WI650",
    "On gross amount of refund given by MERALCO to customers with active contracts as classified by MERALCO (Individual)",
    { payeeType: "Individual", category: "MERALCO refunds" }
  ),
  WC650: entry(
    "WC650",
    "On gross amount of refund given by MERALCO to customers with active contracts as classified by MERALCO (Corporation)",
    { payeeType: "Corporation", category: "MERALCO refunds" }
  ),
  WI651: entry(
    "WI651",
    "On gross amount of refund given by MERALCO to customers with terminated contracts as classified by MERALCO (Individual)",
    { payeeType: "Individual", category: "MERALCO refunds" }
  ),
  WC651: entry(
    "WC651",
    "On gross amount of refund given by MERALCO to customers with terminated contracts as classified by MERALCO (Corporation)",
    { payeeType: "Corporation", category: "MERALCO refunds" }
  ),
  WI660: entry(
    "WI660",
    "On gross amount of interest on the refund of meter deposit whether paid directly to the customers or applied against customer's billings of Residential and General Service customers whose monthly electricity consumption exceeds 200 kwh as classified by MERALCO (Individual)",
    { payeeType: "Individual", category: "MERALCO meter deposit interest" }
  ),
  WC660: entry(
    "WC660",
    "On gross amount of interest on the refund of meter deposit whether paid directly to the customers or applied against customer's billings of Residential and General Service customers whose monthly electricity consumption exceeds 200 kwh as classified by MERALCO (Corporation)",
    { payeeType: "Corporation", category: "MERALCO meter deposit interest" }
  ),
  WI661: entry(
    "WI661",
    "On gross amount of interest on the refund of meter deposit whether paid directly to the customers or applied against customer's billings of Non-Residential customers whose monthly electricity consumption exceeds 200 kwh as classified by MERALCO (Individual)",
    { payeeType: "Individual", category: "MERALCO meter deposit interest" }
  ),
  WC661: entry(
    "WC661",
    "On gross amount of interest on the refund of meter deposit whether paid directly to the customers or applied against customer's billings of Non-Residential customers whose monthly electricity consumption exceeds 200 kwh as classified by MERALCO (Corporation)",
    { payeeType: "Corporation", category: "MERALCO meter deposit interest" }
  ),
  WI662: entry(
    "WI662",
    "On gross amount of interest on the refund of meter deposit whether paid directly to the customers or applied against customer's billings of Residential and General Service customers whose monthly electricity consumption exceeds 200 kwh as classified by other electric Distribution Utilities (DU) (Individual)",
    { payeeType: "Individual", category: "Other DU meter deposit interest" }
  ),
  WC662: entry(
    "WC662",
    "On gross amount of interest on the refund of meter deposit whether paid directly to the customers or applied against customer's billings of Residential and General Service customers whose monthly electricity consumption exceeds 200 kwh as classified by other electric Distribution Utilities (DU) (Corporation)",
    { payeeType: "Corporation", category: "Other DU meter deposit interest" }
  ),
  WI663: entry(
    "WI663",
    "On gross amount of interest on the refund of meter deposit whether paid directly to the customers or applied against customer's billings of Non-Residential customers whose monthly electricity consumption exceeds 200 kwh as classified by other electric Distribution Utilities (DU) (Individual)",
    { payeeType: "Individual", category: "Other DU meter deposit interest" }
  ),
  WC663: entry(
    "WC663",
    "On gross amount of interest on the refund of meter deposit whether paid directly to the customers or applied against customer's billings of Non-Residential customers whose monthly electricity consumption exceeds 200 kwh as classified by other electric Distribution Utilities (DU) (Corporation)",
    { payeeType: "Corporation", category: "Other DU meter deposit interest" }
  ),

  // Political parties / campaigns
  WI680: entry(
    "WI680",
    "Income payments made by political parties and candidates of local and national elections on all their purchases of goods and services related to campaign expenditures, and income payments made by individuals or juridical persons for their purchases of goods and services intended to be given as campaign contributions to political parties and candidates (Individual)",
    { payeeType: "Individual", category: "Political parties / campaigns" }
  ),
  WC680: entry(
    "WC680",
    "Income payments made by political parties and candidates of local and national elections on all their purchases of goods and services related to campaign expenditures, and income payments made by individuals or juridical persons for their purchases of goods and services intended to be given as campaign contributions to political parties and candidates (Corporation)",
    { payeeType: "Corporation", category: "Political parties / campaigns" }
  ),

  // REIT / debt instruments / sugar
  WC690: entry(
    "WC690",
    "Income payments received by Real Estate Investment Trust (REIT) (Corporation)",
    { payeeType: "Corporation", category: "REIT" }
  ),
  WI710: entry(
    "WI710",
    "Interest income derived from any other debt instruments not within the coverage of deposit substitutes and Revenue Regulations No. 14-2012 (Individual)",
    { payeeType: "Individual", category: "Debt instruments interest" }
  ),
  WC710: entry(
    "WC710",
    "Interest income derived from any other debt instruments not within the coverage of deposit substitutes and Revenue Regulations No. 14-2012 (Corporation)",
    { payeeType: "Corporation", category: "Debt instruments interest" }
  ),
  WI720: entry(
    "WI720",
    "Income payments on locally produced raw sugar (Individual)",
    { payeeType: "Individual", category: "Locally produced raw sugar" }
  ),
  WC720: entry(
    "WC720",
    "Income payments on locally produced raw sugar (Corporation)",
    { payeeType: "Corporation", category: "Locally produced raw sugar" }
  ),
};

// ── B. Money Payments Subject to Withholding of Business Tax ────────────────
// by Government or Private Payor (Individual & Corporate)

const GROUP_B = {
  WB080: entry(
    "WB080",
    "Persons Exempt from VAT under Sec. 109BB (creditable) — Government Withholding Agent"
  ),
  WB082: entry(
    "WB082",
    "Persons Exempt from VAT under Sec. 109BB (creditable) — Private Withholding Agent"
  ),
  WV012: entry(
    "WV012",
    "VAT Withholding on Purchases of Goods (with waiver of privilege to claim input tax credit) (creditable)"
  ),
  WV022: entry(
    "WV022",
    "VAT Withholding on Purchases of Services (with waiver of privilege to claim input tax credit) (creditable)"
  ),
};

// ── C. Money Payments Subject to Withholding of Business Tax ────────────────
// by Government Payor Only

const GROUP_C = {
  WB030: entry("WB030", "Tax on Carriers and Keepers of Garages"),
  WB040: entry("WB040", "Franchise Tax on Gas and Utilities"),
  WB050: entry(
    "WB050",
    "Franchise Tax on radio & radio & TV broadcasting companies whose annual gross receipts do not exceed P10M & who are not VAT-registered taxpayers"
  ),
  WB070: entry("WB070", "Tax on Life Insurance Premiums"),
  WB090: entry("WB090", "Tax on Overseas Dispatch, Message or Conversation from the Philippines"),

  // Banks and Non-Bank Financial Intermediaries Performing Quasi-Banking Functions
  WB301: entry(
    "WB301",
    "Tax on Banks and Non-Bank Financial Intermediaries Performing Quasi Banking Functions — A. On interest, commissions and discounts from lending activities as well as income from financial leasing, on the basis of the remaining maturities of instrument from which such receipt are derived — Maturity period is five years or less",
    { rate: "5%", category: "Banks / quasi-banking functions" }
  ),
  WB303: entry(
    "WB303",
    "Tax on Banks and Non-Bank Financial Intermediaries Performing Quasi Banking Functions — A. On interest, commissions and discounts from lending activities as well as income from financial leasing, on the basis of the remaining maturities of instrument from which such receipt are derived — Maturity period is more than five years",
    { rate: "1%", category: "Banks / quasi-banking functions" }
  ),
  WB102: entry(
    "WB102",
    "Tax on Banks and Non-Bank Financial Intermediaries Performing Quasi Banking Functions — B. On dividends and equity shares and net income of subsidiaries",
    { rate: "0%", category: "Banks / quasi-banking functions" }
  ),
  WB103: entry(
    "WB103",
    "Tax on Banks and Non-Bank Financial Intermediaries Performing Quasi Banking Functions — C. On royalties, rentals of property, real or personal, profits from exchange and all other items treated as gross income under the Code",
    { rate: "7%", category: "Banks / quasi-banking functions" }
  ),
  WB104: entry(
    "WB104",
    "Tax on Banks and Non-Bank Financial Intermediaries Performing Quasi Banking Functions — D. On net trading gains within the taxable year on foreign currency, debt securities, derivatives and other similar financial instruments",
    { rate: "7%", category: "Banks / quasi-banking functions" }
  ),

  // Other Non-Banks Financial Intermediaries not Performing Quasi-Banking Functions
  WB108: entry(
    "WB108",
    "Tax on Other Non-Banks Financial Intermediaries not Performing Quasi-Banking Functions — A. On interest, commissions and discounts from lending activities as well as Income from financial leasing, on the basis of the remaining maturities of instrument from which such receipt are derived — Maturity period is five years or less",
    { rate: "5%", category: "Other non-bank financial intermediaries" }
  ),
  WB109: entry(
    "WB109",
    "Tax on Other Non-Banks Financial Intermediaries not Performing Quasi-Banking Functions — A. On interest, commissions and discounts from lending activities as well as Income from financial leasing, on the basis of the remaining maturities of instrument from which such receipt are derived — Maturity period is more than five years",
    { rate: "1%", category: "Other non-bank financial intermediaries" }
  ),
  WB110: entry(
    "WB110",
    "Tax on Other Non-Banks Financial Intermediaries not Performing Quasi-Banking Functions — B. On all other items treated as gross income under the code",
    { rate: "5%", category: "Other non-bank financial intermediaries" }
  ),

  // Agents of foreign insurance companies / international carriers
  WB120: entry(
    "WB120",
    "Business Tax on Agents of Foreign Insurance Companies - Owner of the Property"
  ),
  WB121: entry(
    "WB121",
    "Business Tax on Agents of Foreign Insurance Companies - Insurance Age"
  ),
  WB130: entry("WB130", "Tax on International Carriers"),

  // Amusements / games / cockpits
  WB140: entry("WB140", "Tax on Cockpits"),
  WB150: entry(
    "WB150",
    "Tax on amusement places, such as cabarets, night and day clubs, videoke bars, karaoke bars, karaoke television, karaoke boxes, music lounges and other similar establishments"
  ),
  WB160: entry("WB160", "Tax on Boxing exhibitions"),
  WB170: entry("WB170", "Tax on Professional basketball games"),
  WB180: entry("WB180", "Tax on jai-alai and race tracks"),

  // Stock transactions
  WB200: entry(
    "WB200",
    "Tax on sale, barter or exchange of stocks listed and traded through Local Stock exchange"
  ),
  WB201: entry(
    "WB201",
    "Tax on shares of stock sold or exchanged through initial and secondary public offering — Not over 25%",
    { rate: "4%" }
  ),
  WB202: entry(
    "WB202",
    "Tax on shares of stock sold or exchanged through initial and secondary public offering — Over 25% but not exceeding 33 1/3%",
    { rate: "2%" }
  ),
  WB203: entry(
    "WB203",
    "Tax on shares of stock sold or exchanged through initial and secondary public offering — Over 33 1/3%",
    { rate: "1%" }
  ),
};

/** All ATC entries flattened into a single code → entry map. */
export const ATC_CODES = {
  ...GROUP_A,
  ...GROUP_B,
  ...GROUP_C,
};

/**
 * Look up an ATC entry (case-insensitive) by code; returns null if unknown.
 */
export const getATC = (code) =>
  ATC_CODES[String(code ?? "").trim().toUpperCase()] ?? null;

/** Get the full description text for an ATC code (empty string if unknown). */
export const getATCDescription = (code) => getATC(code)?.description ?? "";

/** Group labels matching the official schedule sections. */
export const ATC_GROUPS = {
  GROUP_A: {
    title: "A. Income Payments subject to Expanded Withholding Tax",
    codes: GROUP_A,
  },
  GROUP_B: {
    title:
      "B. Money Payments Subject to Withholding of Business Tax by Government or Private Payor (Individual & Corporate)",
    codes: GROUP_B,
  },
  GROUP_C: {
    title: "C. Money Payments Subject to Withholding of Business Tax by Government Payor Only",
    codes: GROUP_C,
  },
};

export const ATC = {
  GROUP_A,
  GROUP_B,
  GROUP_C,
  ALL: ATC_CODES,
  get: getATC,
  getDescription: getATCDescription,
};

export default ATC_CODES;
