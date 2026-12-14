// Shared section list for the API docs page + table of contents.
// `id` must match the element id rendered by each card.
export const API_SECTIONS: { id: string; key: string }[] = [
  { id: 'base-url', key: 'api.base.title' },
  { id: 'auth', key: 'api.auth.title' },
  { id: 'overview', key: 'api.endpoints.title' },
  { id: 'create-bin', key: 'api.create.title' },
  { id: 'get-bin', key: 'api.get.title' },
  { id: 'upload', key: 'api.upload.title' },
  { id: 'download', key: 'api.download.title' },
  { id: 'zip', key: 'api.zip.title' },
  { id: 'delete-file', key: 'api.delfile.title' },
  { id: 'delete-bin', key: 'api.delbin.title' },
  { id: 'limits', key: 'api.limits.title' },
  { id: 'errors', key: 'api.errors.title' },
  { id: 'cors', key: 'api.cors.title' },
];
