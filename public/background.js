// MV3 background worker: ensure sensitive extension storage is unavailable to
// untrusted extension contexts. No content scripts or injected provider exist.
async function restrictStorageAccess() {
  await chrome.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' })
  await chrome.storage.session.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' })
}

chrome.runtime.onInstalled.addListener(() => { void restrictStorageAccess() })
chrome.runtime.onStartup.addListener(() => { void restrictStorageAccess() })
