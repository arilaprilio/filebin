'use client';

import { useEffect, useState } from 'react';
import Endpoint from './Endpoint';
import {
  CREATE_REQUEST, CREATE_AUTO, CREATE_RESPONSE,
  GET_REQUEST, GET_OWNER, GET_RESPONSE,
} from '@/app/api-docs/samples1';
import {
  UPLOAD_STEP1, UPLOAD_STEP1_RESPONSE, UPLOAD_STEP2, UPLOAD_STEP2_JS,
  DOWNLOAD_WGET, DOWNLOAD_CURL,
  ZIP_REQUEST, ZIP_RESPONSE,
  DEL_FILE, DEL_FILE_RESPONSE, DEL_BIN, DEL_BIN_RESPONSE,
} from '@/app/api-docs/samples2';
import { useLang } from '@/lib/i18n';

const DEMO_BIN = 'myfiles2024';
const DEMO_KEY = 'rahasia123';

export default function ApiEndpoints() {
  const { t } = useLang();
  const [base, setBase] = useState('https://filebin.example.com');

  useEffect(() => {
    setBase(window.location.origin.replace(/\/$/, ''));
  }, []);

  const fill = (s: string) =>
    s
      .replaceAll('{{BASE}}', base)
      .replaceAll('{{BIN}}', DEMO_BIN)
      .replaceAll('{{KEY}}', DEMO_KEY)
      .replaceAll('{{FILEID}}', 'a1b2c3d4e5f6')
      .replaceAll('{{BUCKET}}', 'filebin')
      .replaceAll('{{URL}}', '<uploadUrl from step 1>');

  return (
    <>
      <Endpoint
        id="create-bin"
        method="POST"
        path="/api/bins"
        titleKey="api.create.title"
        descKey="api.create.desc"
        color="neo-card-green"
        note={t('api.create.note')}
        sections={[
          { label: t('api.request'), code: fill(CREATE_REQUEST) },
          { label: t('api.example'), code: fill(CREATE_AUTO) },
          { label: t('api.response'), code: fill(CREATE_RESPONSE) },
        ]}
      />

      <Endpoint
        id="get-bin"
        method="GET"
        path="/api/bins/:id"
        titleKey="api.get.title"
        descKey="api.get.desc"
        color="neo-card-blue"
        sections={[
          { label: t('api.request'), code: fill(GET_REQUEST) },
          { label: t('api.example'), code: fill(GET_OWNER) },
          { label: t('api.response'), code: fill(GET_RESPONSE) },
        ]}
      />

      <Endpoint
        id="upload"
        method="POST"
        path="/api/bins/:id/files"
        titleKey="api.upload.title"
        descKey="api.upload.desc"
        color="neo-card-yellow"
        note={t('api.upload.sanitize')}
        sections={[
          { label: t('api.upload.step1'), code: fill(UPLOAD_STEP1) },
          { label: t('api.response'), code: fill(UPLOAD_STEP1_RESPONSE) },
          { label: t('api.upload.step2'), code: fill(UPLOAD_STEP2) },
          { label: 'javascript', code: UPLOAD_STEP2_JS },
        ]}
      />

      <Endpoint
        id="download"
        method="GET"
        path="/b/:id/:filename"
        titleKey="api.download.title"
        descKey="api.download.desc"
        color=""
        sections={[
          { label: 'wget', code: fill(DOWNLOAD_WGET) },
          { label: 'curl', code: fill(DOWNLOAD_CURL) },
        ]}
      />

      <Endpoint
        id="zip"
        method="GET"
        path="/api/bins/:id/zip"
        titleKey="api.zip.title"
        descKey="api.zip.desc"
        color="neo-card-blue"
        sections={[
          { label: t('api.request'), code: fill(ZIP_REQUEST) },
          { label: t('api.response'), code: fill(ZIP_RESPONSE) },
        ]}
      />

      <Endpoint
        id="delete-file"
        method="DELETE"
        path="/api/bins/:id/files/:fileId"
        titleKey="api.delfile.title"
        descKey="api.delfile.desc"
        color="neo-card-pink"
        sections={[
          { label: t('api.request'), code: fill(DEL_FILE) },
          { label: t('api.response'), code: fill(DEL_FILE_RESPONSE) },
        ]}
      />

      <Endpoint
        id="delete-bin"
        method="DELETE"
        path="/api/bins/:id"
        titleKey="api.delbin.title"
        descKey="api.delbin.desc"
        color="neo-card-yellow"
        sections={[
          { label: t('api.request'), code: fill(DEL_BIN) },
          { label: t('api.response'), code: fill(DEL_BIN_RESPONSE) },
        ]}
      />
    </>
  );
}
