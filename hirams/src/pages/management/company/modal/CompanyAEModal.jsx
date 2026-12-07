import React, { useState, useEffect, useRef } from "react";
import { Box, Typography, IconButton, Tooltip } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { Business, EditRounded } from "@mui/icons-material";
import CompanyAPI from "../../../../api/endpoints/company.api.js";
import { showSwal, withSpinner } from "../../../../components/ui/swal";
import { validateFormData } from "../../../../utils/form/validation.js";
import {
  formatTIN,
  tinToStorage,
  tinToDisplay,
  formatPhoneNo,
  phoneNoToStorage,
  phoneNoToDisplay,
} from "../../../../utils/formatters/formatter.js";
import ModalContainer from "../../../../components/layouts/modal/ModalContainer.jsx";
import FormGrid from "../../../../components/ui/form/FormGrid.jsx";
import MediaRoute from "../../../../routes/MediaRoute.jsx";
import getThemeColors from "../../../../utils/style/getThemeColors";

const generateLogoFilename = (companyId) => {
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `${companyId}_${rand}.png`;
};

const uploadLogo = async (companyId, file, filename) => {
  const form = new FormData();
  form.append("strLogo", file);
  form.append("strLogoFilename", filename);

  try {
    const res = await CompanyAPI.uploadLogo(companyId, form);
    return res?.strLogo ?? filename;
  } catch {
    return null;
  }
};

function CompanyAEModal({ open, handleClose, company, onCompanySubmitted }) {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const colors = getThemeColors(isDark);

  // Banner gradient — shared blue banner token (identical in both modes)
  const bannerGradient = colors.blue.banner;

  const initialForm = {
    name: "",
    nickname: "",
    tin: "",
    address: "",
    vat: false,
    ewt: false,
    email: "",
    phone: "", // ✅
  };

  const [formData, setFormData] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const fileInputRef = useRef(null);
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);
  const [logoFilename, setLogoFilename] = useState(null);

  const isEditMode = Boolean(company);

  useEffect(() => {
    if (open) {
      setLogoError(false);
      setLogoFile(null);
      setLogoFilename(null);
      if (logoPreview) {
        URL.revokeObjectURL(logoPreview);
        setLogoPreview(null);
      }

      if (company) {
        setFormData({
          name: company.name || "",
          nickname: company.nickname || "",
          tin: tinToDisplay(company.tin) || "",
          address: company.address || "",
          vat: company.vat === "VAT",
          ewt: company.ewt === "EWT",
          email: company.email || "",
          phone: phoneNoToDisplay(company.phone) || "", // ✅
        });
      } else {
        setFormData(initialForm);
      }
      setErrors({});
    }
  }, [open, company]);

  useEffect(() => {
    return () => {
      if (logoPreview) URL.revokeObjectURL(logoPreview);
    };
  }, [logoPreview]);

  const handleLogoClick = () => fileInputRef.current?.click();

  const handleLogoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (logoPreview) URL.revokeObjectURL(logoPreview);

    const filename = generateLogoFilename(company?.id ?? "new");

    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
    setLogoFilename(filename);
    setLogoError(false);
    e.target.value = "";
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const formattedValue =
      name === "tin"
        ? formatTIN(value)
        : name === "phone"
          ? formatPhoneNo(value)
          : value;
    setFormData((prev) => ({ ...prev, [name]: formattedValue }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };
  const handleSwitchChange = (e) => {
    const { name, checked } = e.target;
    setFormData((prev) => ({ ...prev, [name]: checked }));
  };

  const validateForm = () => {
    const validationErrors = validateFormData(formData, "COMPANY");
    setErrors(validationErrors);
    return Object.keys(validationErrors).length === 0;
  };
  const handleSave = async () => {
    if (!validateForm()) return;

    const entity = formData.nickname.trim() || "Company";
    const action = isEditMode ? "updated" : "added";

    try {
      setLoading(true);
      handleClose();

      await withSpinner(entity, async () => {
        let finalLogoFilename = company?.strLogo ?? null;

        if (isEditMode) {
          if (logoFile && logoFilename) {
            const uploaded = await uploadLogo(
              company.id,
              logoFile,
              logoFilename,
            );
            if (uploaded) finalLogoFilename = uploaded;
          }

          const payload = {
            strCompanyName: formData.name,
            strCompanyNickName: formData.nickname,
            strTIN: tinToStorage(formData.tin),
            strAddress: formData.address,
            bVAT: formData.vat ? 1 : 0,
            bEWT: formData.ewt ? 1 : 0,
            strEmail: formData.email,
            strPhoneNo: phoneNoToStorage(formData.phone), // ✅ instead of raw formData.phone
            ...(finalLogoFilename && { strLogo: finalLogoFilename }),
          };
          await CompanyAPI.updateCompany(company.id, payload);
        } else {
          const payload = {
            strCompanyName: formData.name,
            strCompanyNickName: formData.nickname,
            strTIN: tinToStorage(formData.tin),
            strAddress: formData.address,
            bVAT: formData.vat ? 1 : 0,
            bEWT: formData.ewt ? 1 : 0,
            strEmail: formData.email,
          };

          const res = await CompanyAPI.createCompany(payload);
          const newId = res?.company?.nCompanyId;

          if (logoFile && newId) {
            const filename = generateLogoFilename(newId);
            const uploaded = await uploadLogo(newId, logoFile, filename);

            if (uploaded) {
              await CompanyAPI.updateCompany(newId, {
                ...payload,
                strLogo: uploaded,
              });
            }
          }
        }
      });

      await showSwal("SUCCESS", {}, { entity, action });
      onCompanySubmitted?.();
    } catch (error) {
      await showSwal("ERROR", {}, { entity });
    } finally {
      setLoading(false);
    }
  };

  const logoSrc = MediaRoute.resolveCompanyLogo(company, logoPreview);
  const hasLogo =
    Boolean(logoPreview) || Boolean(company?.strLogo && !logoError);

  return (
    <ModalContainer
      open={open}
      handleClose={handleClose}
      title={isEditMode ? "Edit Company" : "Add Company"}
      subTitle={formData.nickname ? `${formData.nickname}` : ""}
      onSave={handleSave}
      loading={loading}
      saveLabel="Save"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: "none" }}
        onChange={handleLogoChange}
      />

      {/* Logo banner */}
      <Box
        sx={{
          background: bannerGradient,
          borderRadius: "12px 12px 0 0",
          px: { xs: 1.5, sm: 2.5 },
          py: { xs: 1.5, sm: 2 },
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 2,
          mb: 0,
        }}
      >
        <Box sx={{ position: "relative", flexShrink: 0 }}>
          <Box
            sx={{
              width: { xs: 70, sm: 90 },
              height: { xs: 70, sm: 90 },
              borderRadius: "50%",
              overflow: "hidden",
              border: `2.5px solid ${isDark ? colors.blue.bannerRingSoft : colors.blue.bannerRing}`,
              boxShadow: `0 4px 12px ${colors.shadow.strong}`,
              bgcolor: colors.slate.btnBg,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {hasLogo ? (
              <img
                src={logoSrc}
                alt="Company Logo"
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
                onError={() => setLogoError(true)}
              />
            ) : (
              <Business
                sx={{
                  fontSize: { xs: "1.8rem", sm: "2.4rem" },
                  color: colors.teal.text,
                }}
              />
            )}
          </Box>

          <Tooltip title="Change logo" placement="bottom">
            <IconButton
              onClick={handleLogoClick}
              size="small"
              sx={{
                position: "absolute",
                bottom: 2,
                right: 2,
                width: { xs: 22, sm: 26 },
                height: { xs: 22, sm: 26 },
                bgcolor: colors.slate.btnBg,
                border: `2px solid ${colors.slate.mutedBorder}`,
                boxShadow: `0 1px 4px ${colors.blue.bannerChipShadow}`,
                "&:hover": {
                  bgcolor: colors.blue.bg,
                  borderColor: colors.blue.text,
                  "& svg": { color: colors.blue.text },
                },
              }}
            >
              <EditRounded
                sx={{
                  fontSize: { xs: "0.65rem", sm: "0.75rem" },
                  color: colors.gray.textSecondary,
                }}
              />
            </IconButton>
          </Tooltip>
        </Box>

        {logoFile && logoFilename && (
          <Typography
            sx={{
              color: colors.blue.bannerTextMuted,
              fontSize: "0.68rem",
              fontStyle: "italic",
              mt: 0.5,
            }}
          >
            {logoFilename}
          </Typography>
        )}
      </Box>

      {/* Form fields */}
      <Box
        sx={{
          border: `1px solid ${colors.slate.borderLight}`,
          borderTop: "none",
          borderRadius: "0 0 12px 12px",
          bgcolor: colors.slate.btnBg,
          p: { xs: 1.5, sm: 2 },
        }}
      >
        <FormGrid
          fields={[
            { label: "Company Name", name: "name", xs: 8 },
            { label: "Nickname", name: "nickname", xs: 4 },
            {
              label: "TIN",
              name: "tin",
              type: "tin",
              xs: 4,
              placeholder: "000 000 000 00000",
            },
            {
              label: "Phone No.",
              name: "phone",
              xs: 4,
              placeholder: "0912-345-6789",
              required: true,
            },
            {
              label: "Email",
              name: "email",
              xs: 4,
              required: true,
            },

            {
              label: "Address",
              name: "address",
              xs: 12,
              multiline: true,
              plainMultiline: true,
              minRows: 2,
              sx: { "& textarea": { resize: "vertical" } },
            },
          ]}
          switches={[
            { label: "Value Added Tax", name: "vat", xs: 6 },
            { label: "Expanded Withholding Tax", name: "ewt", xs: 6 },
          ]}
          formData={formData}
          errors={errors}
          handleChange={handleChange}
          handleSwitchChange={handleSwitchChange}
        />
      </Box>
    </ModalContainer>
  );
}

export default CompanyAEModal;
