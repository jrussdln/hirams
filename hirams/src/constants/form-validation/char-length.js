/**
 * Character-length limits per form field.
 *
 * Source: the current database dump docs/lguph_hiramsdb(8).sql — the varchar(n)
 * / char(n) size of the column each field is saved to. Keys mirror the form
 * groups in src/utils/form/validation.js (VALIDATION_RULES) and use the field
 * names the forms actually pass around, so validators / FormGrid can reuse
 * these limits instead of hard-coding them.
 *
 * Columns typed longtext / mediumtext have no fixed limit and are omitted.
 * Comments show `table.column` the value came from.
 */
export const CHAR_LENGTH = {
  // tblusers
  USER: {
    firstName: 50, // strFName
    middleName: 50, // strMName
    lastName: 50, // strLName
    nickname: 20, // strNickName
    type: 1, // cUserType (char)
    sex: 1, // cSex (char)
    phoneNumber: 20, // strPhoneNo
    email: 50, // strEmail
    username: 50, // strUserName
    password: 100, // strPassword (bcrypt hash; UI enforces its own minimum)
    profileImage: 255, // strProfileImage
    status: 1, // cStatus (char)
    // cpassword is UI-only — no database column.
  },

  // tblcompanies
  COMPANY: {
    name: 50, // strCompanyName
    nickname: 20, // strCompanyNickName
    tin: 17, // strTIN
    address: 200, // strAddress
    email: 50, // strEmail
    phone: 100, // strPhoneNo
    logo: 50, // strLogo
    // vat / ewt are tinyint flags — no character limit.
  },

  // tblclients
  CLIENT: {
    clientName: 100, // strClientName
    nickname: 25, // strClientNickName
    tin: 17, // strTIN
    address: 200, // strAddress
    businessStyle: 20, // strBusinessStyle
    contactPerson: 40, // strContactPerson
    contactNumber: 50, // strContactNumber
    status: 1, // cStatus (char)
  },

  // tblsuppliers
  SUPPLIER: {
    fullName: 100, // strSupplierName
    nickname: 50, // strSupplierNickName
    address: 200, // strAddress
    tin: 17, // strTIN
    status: 1, // cStatus (char)
    // bVAT / bEWT are tinyint flags — no character limit.
  },

  // tblassignees
  ASSIGNEE: {
    name: 100, // strAssigneeName
    nickname: 25, // strAssigneeNickName
    address: 200, // strAddress
    tin: 17, // strTIN
    status: 1, // cStatus (char)
  },

  // tblsuppliercontacts
  CONTACT_SUPPLIER: {
    strName: 50, // strName
    strNumber: 50, // strNumber
    strPosition: 50, // strPosition
    strDepartment: 50, // strDepartment
  },

  // tblsupplierbanks
  BANK_SUPPLIER: {
    strBankName: 50, // strBankName
    strAccountName: 100, // strAccountName
    strAccountNumber: 50, // strAccountNumber
  },

  // tbltransactions (strTitle, venue/delivery fields are longtext)
  TRANSACTION: {
    strCode: 30, // strCode
    strRefNumber: 20, // strRefNumber
    strOfficeName: 40, // strOfficeName
    strOfficeNickName: 20, // strOfficeNickName
    cProcMode: 20, // cProcMode
    cItemType: 1, // cItemType (char)
    cProcSource: 1, // cProcSource (char)
    strPreBid_Venue: 70, // strPreBid_Venue
    strRemarks: 200, // tbltransactionhistories.strRemarks
  },

  // tbltransactionitems (strSpecs is mediumtext)
  TRANSACTION_ITEM: {
    name: 200, // strName
    uom: 10, // strUOM
  },

  // tblpurchaseitems (strSpecs is mediumtext)
  TRANSACTION_OPTION: {
    uom: 20, // strUOM
    brand: 100, // strBrand
    model: 100, // strModel
    productCode: 30, // strProductCode
    cEWTType: 1, // cEWTType (char)
    cPurchaseUnitPriceStatus: 1, // cPurchaseUnitPriceStatus (char)
  },

  // tblpricingsets
  PRICING_SET: {
    name: 20, // strName
  },

  // tblpurchaseorders (strShippingDetails is longtext)
  PURCHASE_ORDER: {
    strPurchaseOrderNo: 20, // strPurchaseOrderNo
    cPaymentTerms: 1, // cPaymentTerms
  },

  // tbljevs
  JEV: {
    strTitle: 100, // strTitle
    strJEVNumber: 20, // strJEVNumber
    cJEVLinkType: 1, // cJEVLinkType (char)
    cStatus: 1, // cStatus (char)
  },

  // tbljournalaccounts
  JOURNAL_ACCOUNT: {
    accountName: 50, // strAccountName
    cAccountType: 1, // cAccountType (char)
  },

  // tblvouchers
  VOUCHER: {
    strNumber: 20, // strNumber
    cType: 1, // cType (char)
    cPaymentTerms: 1, // cPaymentTerms (char)
    cStatus: 1, // cStatus (char)
  },

  // tblvoucher_assignees
  VOUCHER_ASSIGNEE: {
    particular: 300, // strParticular
    strUOM: 20, // strUOM
  },

  // tblinventories
  INVENTORY: {
    strReceiptNumber: 20, // strReceiptNumber
    cStatus: 1, // cStatus (char)
  },

  // tblserialnumbers
  SERIAL_NUMBER: {
    strSerialNumber: 50, // strSerialNumber
  },

  // tbldirectcostoptions
  DIRECT_COST_OPTION: {
    costName: 20, // strName
  },

  // tblpayees
  PAYEE: {
    strPayeeName: 100, // strPayeeName
  },

  // tblnotifications (strData is longtext)
  NOTIFICATION: {
    strTitle: 150, // strTitle
    strNotification: 500, // strNotification
    strRoute: 255, // strRoute
    cAudience: 1, // cAudience (char)
    cTargetRole: 1, // cTargetRole (char)
    cNotificationType: 1, // cNotificationType (char)
    cCategory: 1, // cCategory (char)
  },
};

/**
 * Select / code fields whose form value is a human-readable label that gets
 * mapped to a short DB code on save (e.g. "Management" -> "M"). Their column
 * length cannot be validated against the submitted form value.
 */
export const CODE_FIELDS = new Set([
  "type", // cUserType
  "sex", // cSex
  "status", // cStatus
  "cStatus", // cStatus
  "cItemType", // tbltransactions.cItemType
  "cProcMode", // tbltransactions.cProcMode
  "cProcSource", // tbltransactions.cProcSource
  "cPaymentTerms", // tblpurchaseorders / tblvouchers
  "paymentTerms", // form alias of cPaymentTerms
  "cEWTType", // tblpurchaseitems.cEWTType
  "cPurchaseUnitPriceStatus", // tblpurchaseitems.cPurchaseUnitPriceStatus
  "cJEVLinkType", // tbljevs.cJEVLinkType
  "cAccountType", // tbljournalaccounts.cAccountType
  "cType", // tblvouchers.cType
  "cAudience", // tblnotifications.cAudience
  "cTargetRole", // tblnotifications.cTargetRole
  "cNotificationType", // tblnotifications.cNotificationType
  "cCategory", // tblnotifications.cCategory
]);

/**
 * UI-only caps for fields whose DB column has no fixed length (longtext) or
 * whose value is a code, so the limit cannot come from the schema.
 */
export const UI_LIMITS = {
  deliveryPlace: 70, // Pricing StatusModal / UpdateDeliveryInfoModal "Place"
};

export default CHAR_LENGTH;
