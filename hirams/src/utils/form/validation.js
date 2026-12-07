// ✅ Centralized validation utility
import { VALIDATION_MESSAGES as M } from "../../constants/form-validation/messages.js";
import {
  CHAR_LENGTH,
  CODE_FIELDS,
} from "../../constants/form-validation/char-length.js";

export const VALIDATION_RULES = {
  USER: {
    firstName: { required: true, message: M.user.firstName },
    lastName: { required: true, message: M.user.lastName },
    nickname: { required: true, message: M.user.nickname },
    type: { required: true, message: M.user.type },
    sex: { required: true, message: M.user.sex },
    phoneNumber: {
      required: true,
      validator: (value) => {
        const digits = value.replace(/\D/g, "");
        return /^09\d{9}$/.test(digits);
      },
      message: M.common.phoneNumber,
    },
    username: { required: true, message: M.user.username },
    email: {
      required: true,
      validator: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
      message: M.common.validEmail,
    },
    password: {
      required: true,
      validator: (value) => {
        if (!value) return M.user.passwordRequired;

        const missing = [];

        if (value.length < 8) missing.push(M.common.passwordRequirement.length);
        if (!/[A-Z]/.test(value))
          missing.push(M.common.passwordRequirement.uppercase);
        if (!/[a-z]/.test(value))
          missing.push(M.common.passwordRequirement.lowercase);
        if (!/[0-9]/.test(value))
          missing.push(M.common.passwordRequirement.number);
        if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(value))
          missing.push(M.common.passwordRequirement.special);

        if (missing.length === 0) return true;

        return M.common.passwordNeeds(missing);
      },
      message: M.common.invalidPassword,
    },
    cpassword: {
      required: false,
      message: M.user.confirmPassword,
    },
  },

  USER_EDIT: {
    firstName: { required: true, message: M.user.firstName },
    lastName: { required: true, message: M.user.lastName },
    nickname: { required: true, message: M.user.nickname },
    type: { required: true, message: M.user.type },
    sex: { required: true, message: M.user.sex },
    phoneNumber: {
      required: true,
      validator: (value) => {
        const digits = value.replace(/\D/g, "");
        return /^09\d{9}$/.test(digits);
      },
      message: M.common.phoneNumber,
    },
    username: { required: true, message: M.user.username },
    email: {
      required: true,
      validator: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
      message: M.common.validEmail,
    },
    password: {
      required: false,
      validator: (value) => {
        if (!value) return true; // Optional in edit mode

        const missing = [];

        if (value.length < 8) missing.push(M.common.passwordRequirement.length);
        if (!/[0-9]/.test(value))
          missing.push(M.common.passwordRequirement.number);
        if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(value))
          missing.push(M.common.passwordRequirement.special);

        if (missing.length === 0) return true;

        return M.common.passwordNeeds(missing);
      },
      message: M.common.invalidPassword,
    },
    cpassword: {
      required: false,
      message: M.user.confirmPassword,
    },
  },

  CLIENT: {
    clientName: { required: true, message: M.client.clientName },
    nickname: { required: true, message: M.user.nickname },

    tin: {
      required: false,
      validator: (value) => {
        // Remove all non-digit characters (spaces, dashes, etc.)
        const digits = value.replace(/\D/g, "");
        return (
          digits.length === 0 || (digits.length >= 9 && digits.length <= 14)
        );
      },
      message: M.common.tin,
    },

    contactNumber: {
      required: false,
      validator: (value) => {
        // Remove all non-digit characters (spaces, dashes, etc.)
        const digits = value.replace(/\D/g, "");
        // Must be exactly 11 digits and start with 09
        return digits.length === 0 || /^09\d{9}$/.test(digits);
      },
      message: M.client.contactNumber,
    },

    address: { required: false },
    businessStyle: { required: false },
    contactPerson: { required: false },
  },

  COMPANY: {
    name: { required: true, message: M.company.name },
    nickname: { required: true, message: M.company.nickname },
    tin: {
      required: false,
      validator: (value) => {
        const digits = value.replace(/\D/g, "");
        return (
          digits.length === 0 || (digits.length >= 9 && digits.length <= 14)
        );
      },
      message: M.common.tin,
    },
    email: {
      required: true,
      validator: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
      message: M.common.validEmail,
    },
    phone: {
      required: true,
      validator: (value) => {
        const digits = value.replace(/\D/g, "");
        return /^09\d{9}$/.test(digits);
      },
      message: M.company.phone,
    },
    address: { required: false },
    vat: { required: false },
    ewt: { required: false },
  },

  SUPPLIER: {
    fullName: { required: true, message: M.supplier.fullName },
    nickname: {
      required: true,
      message: M.supplier.nickname,
      validator: (value) =>
        value.length <= 50 ? true : M.supplier.nicknameMaxLength,
      maxLength: 50,
    },
    tin: {
      required: false,
      validator: (value) => {
        // Remove all non-digit characters (spaces, dashes, etc.)
        const digits = value.replace(/\D/g, "");
        return (
          digits.length === 0 || (digits.length >= 9 && digits.length <= 14)
        );
      },
      message: M.common.tin,
    },
    address: { required: false },
  },

  CONTACT_SUPPLIER: {
    strName: { required: true, message: M.contactSupplier.strName },
    strNumber: {
      required: true,
      validator: (value) => {
        // Remove all non-digit characters (spaces, dashes, etc.)
        const digits = value.replace(/\D/g, "");
        // Must be exactly 11 digits and start with 09
        return /^09\d{9}$/.test(digits);
      },
      message: M.contactSupplier.strNumber,
    },
    strPosition: { required: false },
    strDepartment: { required: false },
  },

  BANK_SUPPLIER: {
    strBankName: {
      required: true,
      message: M.bankSupplier.strBankName,
    },
    strAccountName: {
      required: true,
      message: M.bankSupplier.strAccountName,
    },
    strAccountNumber: {
      required: true,
      validator: (value) => {
        // Remove all non-digit characters (spaces, dashes, etc.)
        const digits = value.replace(/\D/g, "");
        // Accept 10-16 digits (more flexible range for different banks)
        return /^\d{10,16}$/.test(digits);
      },
      message: M.bankSupplier.strAccountNumber,
    },
  },

  TRANSACTION: {
    // --- Step 0 : Basic Info ---
    strCode: {
      required: true,
      message: M.transaction.strCode,
    },
    nCompanyId: {
      required: true,
      message: M.transaction.nCompanyId,
    },
    nClientId: {
      required: true,
      message: M.transaction.nClientId,
    },
    strOfficeName: {
      required: false,
      message: M.transaction.strOfficeName,
    },
    strOfficeNickName: {
      required: false,
      message: M.transaction.strOfficeNickName,
    },

    // --- Step 1 : Procurement ---
    strTitle: {
      required: true,
      message: M.transaction.strTitle,
    },
    cItemType: {
      required: true,
      message: M.transaction.cItemType,
    },
    cProcMode: {
      required: true,
      message: M.transaction.cProcMode,
    },
    cProcSource: {
      required: true,
      message: M.transaction.cProcSource,
    },
    strRefNumber: {
      required: false,
    },
    dTotalABC: {
      required: false,
      validator: (value) => {
        if (!value) return true;
        return !isNaN(value) && Number(value) >= 0;
      },
      message: M.transaction.dTotalABC,
    },

    // --- Step 2 : Schedule ---
    dtPreBid: {
      required: false,
    },
    strPreBid_Venue: {
      required: false,
    },
    dtDocIssuance: {
      required: false,
    },
    strDocIssuance_Venue: {
      required: false,
    },
    dtDocSubmission: {
      required: false,
    },
    strDocSubmission_Venue: {
      required: false,
    },
    dtDocOpening: {
      required: false,
    },
    strDocOpening_Venue: {
      required: false,
    },
  },

  TRANSACTION_ITEM: {
    name: { required: true, message: M.transactionItem.name },
    specs: {
      required: true,
      message: M.common.specifications,
      isHtml: true,
    },
    qty: { required: true, message: M.common.quantity },
    uom: { required: true, message: M.common.uom },
    abc: { required: false, message: M.transactionItem.abc },
  },

  TRANSACTION_OPTION: {
    nSupplierId: { required: true, message: M.transactionOption.nSupplierId },
    specs: {
      required: true,
      message: M.common.specifications,
      isHtml: true,
    },
    quantity: { required: true, message: M.common.quantity },
    uom: { required: true, message: M.common.uom },
    brand: { required: true, message: M.transactionOption.brand },
    model: { required: true, message: M.transactionOption.model },
    unitPrice: { required: true, message: M.transactionOption.unitPrice },
  },
};

// utils/form/validation.js

export const stripHtml = (html) => {
  const div = document.createElement("div");
  div.innerHTML = html;
  return div.textContent || div.innerText || "";
};

// Prefer the human-readable label from the required message
// (e.g. "First Name is required" -> "First Name"), fall back to the field key.
const labelFor = (field, rule) =>
  rule.message?.match(/^(.+?) is required\.?$/i)?.[1] ||
  M.common.fieldLabels[field] ||
  field;

export const validateFormData = (formData, formType) => {
  const rules = VALIDATION_RULES[formType];
  const errors = {};

  if (!rules) return errors;

  // USER_EDIT shares the USER column lengths; an explicit rule.maxLength
  // (set by a form field) always wins over the schema reference.
  const lengths =
    CHAR_LENGTH[formType] ?? CHAR_LENGTH[formType.replace(/_EDIT$/, "")];

  for (const [field, rule] of Object.entries(rules)) {
    let valueRaw = formData[field]?.toString().trim();

    // if the field is HTML (like ReactQuill)
    const value = rule.isHtml ? stripHtml(valueRaw).trim() : valueRaw;

    // Required field check
    if (rule.required && !value) {
      errors[field] = rule.message || M.common.fieldRequired(field);
      continue;
    }

    // Character limit check (schema default, overridable per rule)
    const max = rule.maxLength ?? lengths?.[field];
    if (max && value && !CODE_FIELDS.has(field) && value.length > max) {
      errors[field] = M.common.maxLength(labelFor(field, rule), max);
      continue;
    }

    // Custom validator function
    if (rule.validator && value) {
      const result = rule.validator(value);

      // If validator returns a string, use it as the error message
      if (typeof result === "string") {
        errors[field] = result;
      }
      // If validator returns false, use the default message
      else if (result === false) {
        errors[field] = rule.message || M.common.fieldInvalid(field);
      }
      // If validator returns true, no error
    }
  }

  return errors;
};
