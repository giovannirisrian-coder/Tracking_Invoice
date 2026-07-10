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
  userCreated: 'User created successfully',
  userUpdated: 'User updated successfully',
  userStatusUpdated: (status) => `User status updated to ${status}`,
  draftSaved: 'Draft saved successfully',
  draftFailed: 'Failed to save draft. Please check required fields.',
  sapRecordCreated: 'SAP record created successfully',
  transactionSubmitted: 'Transaction submitted successfully',
  transactionApproved: 'Transaction approved successfully',
  verificationComplete: 'Verification completed successfully',
  sentForReview: 'Transaction sent back for review',
  submitFailed: 'Action failed. Please try again.',
}
