/**
 * User-facing validation messages.
 *
 * Extracted from src/utils/form/validation.js so message copy lives with the
 * other form-validation constants (see char-length.js) instead of being
 * hard-coded in the rules.
 */
export const VALIDATION_MESSAGES = {
  // Shared across several form groups
  common: {
    fieldRequired: (field) => `${field} is required`,
    fieldInvalid: (field) => `${field} is invalid`,
    maxLength: (label, max) => `${label} must not exceed ${max} characters`,
    // Friendly names for fields whose rule message is not "<Label> is required"
    fieldLabels: {
      phoneNumber: "Phone Number",
      phone: "Phone Number",
      email: "Email",
      username: "Username",
      password: "Password",
      cpassword: "Confirm Password",
      tin: "TIN",
      contactNumber: "Contact Number",
      strNumber: "Number",
      dTotalABC: "Total ABC",
      strCode: "Transaction Code",
      strRefNumber: "Reference Number",
      cProcMode: "Procurement Mode",
      cItemType: "Item Type",
      cProcSource: "Procurement Source",
      strPreBid_Venue: "Pre-bid Venue",
      strAccountNumber: "Account Number",
      strAccountName: "Account Name",
      strBankName: "Bank Name",
      uom: "UOM",
      strUOM: "UOM",
      specs: "Specifications",
      qty: "Quantity",
      quantity: "Quantity",
      productCode: "Product Code",
      strPurchaseOrderNo: "PO Number",
      strTitle: "Title",
      strJEVNumber: "JEV Number",
      accountName: "Account Name",
      particular: "Particular",
      strReceiptNumber: "Receipt Number",
      strSerialNumber: "Serial Number",
      costName: "Name",
    },
    passwordNeeds: (missing) => `Password needs: ${missing.join(", ")}`,
    passwordRequirement: {
      length: "8 characters",
      uppercase: "uppercase",
      lowercase: "lowercase",
      number: "number",
      special: "special character",
    },
    invalidPassword: "Invalid password",
    phoneNumber: "Phone Number must start with 09 and be 11 digits",
    validEmail: "Please enter a valid email address",
    tin: "TIN must be 9 – 14 digits",
    specifications: "Specifications are required",
    quantity: "Quantity is required",
    uom: "UOM is required",
  },

  // tblusers — Add / Edit user
  user: {
    firstName: "First Name is required",
    lastName: "Last Name is required",
    nickname: "Nickname is required",
    type: "Type is required",
    sex: "Sex is required",
    username: "Username is required",
    passwordRequired: "Password is required",
    confirmPassword: "Please confirm your password",
  },

  // tblclients
  client: {
    clientName: "Client Name is required",
    contactNumber:
      "Contact Number must start with 09 and be 11 digits (e.g., 0912-345-6789)",
  },

  // tblcompanies
  company: {
    name: "Company Name is required",
    nickname: "Company Nickname is required",
    phone: "Phone Number must start with 09 and be 11 digits (e.g., 0912-345-6789)",
  },

  // tblsuppliers
  supplier: {
    fullName: "Supplier Name is required",
    nickname: "Supplier Nickname is required",
    nicknameMaxLength: "Nickname must not exceed 50 characters",
  },

  // tblsuppliercontacts
  contactSupplier: {
    strName: "Name is required",
    strNumber:
      "Number must start with 09 and be 11 digits (e.g., 0912-345-6789)",
  },

  // tblsupplierbanks
  bankSupplier: {
    strBankName: "Bank Name is required",
    strAccountName: "Account Name is required",
    strAccountNumber: "Account Number must be 10–16 digits",
  },

  // tbltransactions
  transaction: {
    strCode: "Transaction Code is required",
    nCompanyId: "Company is required",
    nClientId: "Client is required",
    strOfficeName: "Office is required",
    strOfficeNickName: "Office Nickname is required",
    strTitle: "Title is required",
    cItemType: "Item Type is required",
    cProcMode: "Procurement Mode is required",
    cProcSource: "Procurement Source is required",
    dTotalABC: "Total ABC must be a valid number",
  },

  // tbltransactionitems
  transactionItem: {
    name: "Item Name is required",
    abc: "Total ABC is required",
  },

  // tblpurchaseitems
  transactionOption: {
    nSupplierId: "Supplier is required",
    brand: "Brand is required",
    model: "Model is required",
    unitPrice: "Unit Price is required",
  },

  // Auth screens
  AUTH: {
    usernameRequired: "Username is required.",
    emailRequired: "Email address is required.",
    checkInputs: "Please check your inputs and try again.",
    resetLinkExpired: "This reset link has expired. Please request a new one.",
  },

  // Shared page-level errors
  PAGE: {
    nameRequired: "Name is required.",
    nameMaxLength: (label, max) => `${label} must not exceed ${max} characters.`,
    required: "Required",
    invalidAmount: "Enter valid amount",
    missingUserId: "User ID missing.",
    linkNotFound: "Link not found",
    noPurchaseOrder: "No purchase order returned",
    failedLoadPriceRequests: "Failed to load price change requests.",
    unknownRole: (role) => `Unknown role: ${role}`,
  },

  // Assignee
  ASSIGNEE: {
    nameRequired: "Assignee name is required.",
    nameExists: "This assignee name already exists.",
  },

  // Transaction canvas
  CANVAS: {
    supplierContactRequired: "Supplier contact is required.",
    itemAbcRequiredNoTotal:
      "Item ABC is required when transaction has no total ABC",
    itemAbcRequiredWithOthers:
      "Item ABC is required since other items have ABC values",
    totalItemsAbcExceeds: (total, txnAbc) =>
      `Total items ABC (₱${total}) would exceed Transaction ABC (₱${txnAbc})`,
  },

  // Journal entry voucher lines
  JEV: {
    accountRequired: "Account is required",
    amountPositive: "Amount must be > 0",
    accountDuplicate:
      "This account already exists here — please choose a different one.",
    totalExceeds: (grandTotal, remaining) =>
      `Total cannot exceed ₱${grandTotal}. Remaining max: ₱${remaining}`,
  },

  // Pricing
  PRICING: {
    itemSellingTotalExceeds: (name, selling, cap) =>
      `"${name}" selling total ₱${selling} exceeds its ABC of ₱${cap}. Lower the markup.`,
    sellingTotalExceeds: (selling, cap) =>
      `Selling total (₱${selling}) exceeds transaction ABC ₱${cap}. Lower the markup.`,
  },

  // Vouchers
  VOUCHER: {
    assigneeNameRequired: "Assignee name is required",
    nicknameRequired: "Nickname is required",
    particularRequired: "Particular is required",
    paymentTermsRequired: "Payment terms is required",
    amountPositive: "Amount must be greater than 0",
    amountPositiveShort: "Amount must be > 0",
    quantityPositive: "Quantity must be greater than 0",
    quantityPositiveShort: "Quantity must be > 0",
    ewtNonNegative: "EWT must be 0 or more",
    ewtExceedsLineTotal: "EWT cannot exceed the line total",
  },

  // Account settings
  SETTINGS: {
    firstNameRequired: "First name is required.",
    lastNameRequired: "Last name is required.",
    nicknameRequired: "Nickname is required.",
  },

  // Purchasing / inventory
  PURCHASING: {
    shippingDetailsRequired: "Shipping details is required.",
    paymentTermsRequired: "Payment terms is required.",
    serialQtyLimit: (max) =>
      `Quantity limit reached — ${max} serial number(s) on this line.`,
    snNotReceived: "This S/N was not part of the received items.",
    serialAlreadyListed: (sn) => `"${sn}" is already in the list.`,
    serialAlreadyRecorded: (sn) => `"${sn}" is already recorded for this item.`,
    cameraAccess: "Could not access the camera. Check permissions and try again.",
    takeBackLimited: (got, asked) =>
      `Could only take back ${got} of ${asked} unit(s) — the record was refreshed.`,
  },

  // Pricing sets
  PRICING_SET: {
    nameRequired: "Name is required.",
    missingTransactionId: "Transaction ID missing for new set.",
  },

  // Operation feedback (errors shown via toast / inline status)
  TOAST: {
    otpSendFailed: "Failed to send OTP. Please check your email.",
    processingRequest: "Processing your request…",
    saveItemsFailed: "Failed to save items. Please try again.",
    selectProcurementOfficer: "Please select a procurement officer",
    saveBankFailed: "Failed to save bank",
    saveContactFailed: "Failed to save contact",
    saveDirectCostFailed: "Failed to save direct cost.",
    deleteDirectCostFailed: "Failed to delete direct cost.",
    loadBanksFailed: "Failed to load banks.",
    loadContactsFailed: "Failed to load contacts.",
  },
};

export default VALIDATION_MESSAGES;

/**
 * General UI copy (statuses, duplicate checks, auth, CRUD feedback, etc.).
 * Moved here from src/utils/helpers/uiMessages.js so all message text lives
 * in one place; import as `UI_MESSAGES` (alias it to `uiMessages` in callers).
 */
export const UI_MESSAGES = {
  common: {
    // Status management
    activating: "Activating ",
    deactivating: "Deactivating ",
    approving: "Approving ",
    adding: "Adding ",
    updating: "Updating ",
    deleting: "Deleting ",
    ellipsis: " ...",
    // Error messages
    errorReqChar: "Please enter the required character to proceed.",
    errorUserType: "Please select a user type before approving.",
    errorMessage: "Something went wrong. Please try again.",
    // Duplicates
    emailExists: "This email already exists.",
    usernameExists: "This username already exists.",
    // Login
    invalidInput: "Please enter your Username and Password.",
    processingInput: "Processing... Please Wait.",
    successInput: "Redirecting...",
    failedAttempt: "Login failed. Account does not exist or inactive.",
    invalidPassword: "Password is incorrect.",
    // One message for a wrong username AND a wrong password. Saying which of
    // the two was wrong tells an attacker that the username exists.
    invalidCredentials: "Incorrect username or password.",
    // Shown on the login form when the interceptor bounced an expired session.
    sessionExpired: "Your session has expired. Please sign in again.",
    // Change password
    requiredPassword: "Password is required.",
    failedVerification: "Current password is required.",
    confirmPassword: "Please confirm your new password.",
    failedUpdatePassword: "Failed to update password. Please try again.",
    // Revert
    errorRevert: "This transaction cannot be reverted.",
    // Transaction item
    invalidABC: "ABC is required when transaction has no ABC value",
    // CRUD operations
    addedSuccessfully: " added successfully!",
    updatedSuccessfully: " updated successfully!",
    deletedSuccessfully: " deleted successfully!",
    processedSuccessfully: " processed successfully!",
    revertedSuccessfully: " reverted successfully!",
    verifiedSuccessfully: " verified successfully!",
    finalizedSuccessfully: " finalized successfully!",
    // Transaction action modal
    errorAction: "This transaction cannot proceed further.",
    errorVerified: "This transaction cannot be verified further",
    // Tooltip transaction canvas
    atLeastOneItem: "Please add at least one item first.",
    loadingItem: "Loading items...",
    mustBeFulfilled: "All item quantities must be fulfilled.",
    mustBeFulfilledBeforeExporting:
      "All item quantities must be fulfilled before exporting",
    // Pricing
    unsavedChanges:
      "You have unsaved changes that will be lost. Are you sure you want to leave?",
    // Markup
    greaterThanZero: "Enter a valid percentage greater than 0",
  },
};
