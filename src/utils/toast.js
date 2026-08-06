import { toast as sonnerToast } from 'vue-sonner'

const DEFAULT_DURATION = 2500

export function toastSuccess(message, options = {}) {
  sonnerToast.success(message, {
    duration: DEFAULT_DURATION,
    ...options,
  })
}

export function toastError(message, options = {}) {
  sonnerToast.error(message, {
    duration: DEFAULT_DURATION,
    ...options,
  })
}

export const toastMessages = {
  loginSuccess: (name) => `Welcome back, ${name}`,
  loginInvalid: 'Invalid email address. Select a role or use a registered mock user email.',
  loginInactive: 'Account is inactive. Please contact your administrator.',
  logoutSuccess: 'You have been logged out successfully',
  resetEmailSent: 'Password reset instructions have been sent to the mock email.',
  resetEmailUnknown: 'No account was found for this email address.',
  resetEmailInactive: 'Password reset is unavailable because this account is inactive.',
  passwordMismatch: 'New password and confirmation do not match.',
  passwordUpdated: 'Password updated successfully.',
  resetLinkInvalid: 'This password reset link is invalid or the account is unavailable.',
  userCreated: 'User created successfully',
  userUpdated: 'User updated successfully',
  userStatusUpdated: (status) => `User status updated to ${status}`,
  draftSaved: 'Draft saved successfully',
  draftFailed: 'Failed to save draft. Please check required fields.',
  mscsRequiredFiles: 'Calculation and Bill of Lading are required before submission.',
  sapRecordCreated: 'SAP record created successfully',
  transactionSubmitted: 'Transaction submitted successfully',
  transactionApproved: 'Transaction approved successfully',
  verificationComplete: 'Verification completed successfully',
  sentForReview: 'Transaction sent back for review',
  awbRequired: 'AWB Number is required before Treasury II can approve.',
  submitFailed: 'Action failed. Please try again.',
}
