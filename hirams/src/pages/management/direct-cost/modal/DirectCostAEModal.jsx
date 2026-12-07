import { CHAR_LENGTH as CL } from "../../../../constants/form-validation/char-length.js";
import { VALIDATION_MESSAGES as M } from "../../../../constants/form-validation/messages.js";
import React, { useState, useEffect } from "react";
import ModalContainer from "../../../../components/layouts/modal/ModalContainer.jsx";
import { Box } from "@mui/material";
import DirectCostOptionAPI from "../../../../api/endpoints/direct-cost-option.api.js";
import { showSwal, withSpinner } from "../../../../components/ui/swal";
import FormGrid from "../../../../components/ui/form/FormGrid.jsx";

function DirectCostAEModal({ open, onClose, initialData = null, onSaved }) {
  const isEditMode = Boolean(initialData);
  const [formData, setFormData] = useState({ costName: "" });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      if (isEditMode && initialData) {
        setFormData({
          costName: initialData.strName || initialData.costName || "",
        });
      } else {
        setFormData({ costName: "" });
      }
      setErrors({});
    }
  }, [initialData, open, isEditMode]);

  if (!open) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    // Clear error on change
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.costName.trim()) {
      newErrors.costName = M.PAGE.nameRequired;
    } else if (formData.costName.length > CL.DIRECT_COST_OPTION.costName) {
      newErrors.costName = M.PAGE.nameMaxLength("Name", CL.DIRECT_COST_OPTION.costName);
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    const entity = formData.costName.trim();
    const action = isEditMode ? "updated" : "added";

    try {
      setLoading(true);
      onClose();

      await withSpinner(entity, async () => {
        if (isEditMode) {
          await DirectCostOptionAPI.updateDirectCostOption(initialData.id, {
            strName: formData.costName.trim(),
          });
        } else {
          await DirectCostOptionAPI.createDirectCostOption({
            strName: formData.costName.trim(),
          });
        }
      });

      await showSwal("SUCCESS", {}, { entity, action });
      onSaved?.();
    } catch (err) {
      console.error(`❌ Error ${action} direct cost:`, err);
      await showSwal("ERROR", {}, { entity });
    } finally {
      setLoading(false);
    }
  };

  const fields = [
    {
      name: "costName",
      label: "Cost Name",
      type: "text",
      xs: 12,
      placeholder: "Enter direct cost name",
    },
  ];

  return (
    <ModalContainer
      open={open}
      handleClose={onClose}
      title={isEditMode ? "Edit Direct Cost" : "Add Direct Cost"}
      subTitle={formData.costName?.trim() ? `${formData.costName.trim()}` : ""}
      onSave={handleSave}
      saveLabel={isEditMode ? "Save Changes" : "Add"}
      loading={loading}
    >
      <Box sx={{ mt: 1 }}>
        <FormGrid
          fields={fields}
          formData={formData}
          errors={errors}
          handleChange={handleChange}
          onLastFieldTab={handleSave}
          autoFocus={true}
        />
      </Box>
    </ModalContainer>
  );
}

export default DirectCostAEModal;
