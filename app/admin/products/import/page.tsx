'use client';

import React, { useState, useEffect } from 'react';
import {
  Download,
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Play,
  RotateCcw,
  Plus,
  Loader2,
  Layers,
} from 'lucide-react';
import {
  CANONICAL_PRODUCT_CSV_HEADERS,
  parseCsv,
  autoDetectColumnMap,
  type CanonicalCsvField,
} from '@/lib/csv';

interface PreviewMetrics {
  totalRows: number;
  uniqueProducts: number;
  totalVariants: number;
  validRows: number;
  invalidRows: number;
  duplicateRows: number;
  validImages: number;
  failedImages: number;
  newProducts: number;
  productsToUpdate: number;
  unmappedCategories: string[];
  unmappedSizes: string[];
  errors: Array<{
    rowNumber: number;
    parentSku: string;
    variantSku: string;
    field: string;
    message: string;
  }>;
}

interface ImportJobSummary {
  id: string;
  fileName: string;
  mode: string;
  status: string;
  batchSize: number;
  totalRows: number;
  uniqueProducts: number;
  validRows: number;
  invalidRows: number;
  processedRows: number;
  createdProducts: number;
  updatedProducts: number;
  createdVariants: number;
  updatedVariants: number;
  validImages: number;
  failedImages: number;
  createdAt: string;
}

export default function AdminBulkImportPage() {
  const [csvText, setCsvText] = useState('');
  const [fileName, setFileName] = useState('');
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [columnMap, setColumnMap] = useState<Record<string, CanonicalCsvField | ''>>({});
  const [categoryMap, setCategoryMap] = useState<Record<string, string>>({});
  const [sizeMap, setSizeMap] = useState<Record<string, string>>({});
  const [mode, setMode] = useState<'CREATE_ONLY' | 'UPDATE_ONLY' | 'UPSERT'>('UPSERT');
  const [batchSize, setBatchSize] = useState(50);
  const [clearEmptyCells, setClearEmptyCells] = useState(false);

  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([]);
  const [sizeOptions, setSizeOptions] = useState<string[]>([]);
  const [jobs, setJobs] = useState<ImportJobSummary[]>([]);

  const [previewJobId, setPreviewJobId] = useState<string | null>(null);
  const [preview, setPreview] = useState<PreviewMetrics | null>(null);
  const [activeJob, setActiveJob] = useState<ImportJobSummary | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const loadMetaAndJobs = async () => {
    const [catRes, sizeRes, jobsRes] = await Promise.all([
      fetch('/api/admin/categories'),
      fetch('/api/admin/sizes'),
      fetch('/api/admin/import/jobs'),
    ]);
    if (catRes.ok) {
      const cJson = await catRes.json();
      setCategories(cJson.data.categories || []);
    }
    if (sizeRes.ok) {
      const sJson = await sizeRes.json();
      const opts = new Set<string>();
      for (const p of sJson.data || []) {
        for (const o of p.options || []) {
          if (o.isActive) opts.add(o.label);
        }
      }
      setSizeOptions(Array.from(opts));
    }
    if (jobsRes.ok) {
      const jJson = await jobsRes.json();
      setJobs(jJson.data || []);
    }
  };

  useEffect(() => {
    loadMetaAndJobs();
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setPreview(null);
    setPreviewJobId(null);
    setActiveJob(null);

    const text = await file.text();
    const parsed = parseCsv(text);
    if (parsed.headers.length === 0) {
      setError('Could not detect CSV headers. Ensure the file is UTF-8 encoded.');
      return;
    }
    setFileName(file.name);
    setCsvText(text);
    setCsvHeaders(parsed.headers);
    setColumnMap(autoDetectColumnMap(parsed.headers));
  };

  const runPreview = async () => {
    if (!csvText) return;
    setError('');
    setLoadingPreview(true);
    try {
      const res = await fetch('/api/admin/import/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'preview',
          csvText,
          fileName,
          mode,
          batchSize,
          clearEmptyCells,
          columnMap,
          categoryMap,
          sizeMap,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message || 'Validation failed');
        return;
      }
      setPreviewJobId(json.data.jobId);
      setPreview(json.data.preview);
      loadMetaAndJobs();
    } catch {
      setError('Network error during validation preview');
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleCreateMissingCategory = async (rawName: string) => {
    setError('');
    const cleanName = rawName.includes('>')
      ? rawName.split('>').pop()!.trim()
      : rawName.trim();
    const res = await fetch('/api/admin/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: cleanName }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json?.error?.message || `Failed to create "${cleanName}"`);
      return;
    }
    setCategoryMap((prev) => ({ ...prev, [rawName]: json.data.id }));
    await loadMetaAndJobs();
    showToast(`Created category "${cleanName}" — click Re-Validate Preview`);
  };

  const runBatchedImport = async (targetJobId: string) => {
    setProcessing(true);
    setError('');
    try {
      let done = false;
      while (!done) {
        const res = await fetch('/api/admin/import/jobs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'process-batch', jobId: targetJobId }),
        });
        const json = await res.json();
        if (!res.ok) {
          setError(json?.error?.message || 'Batch processing failed');
          break;
        }
        const job: ImportJobSummary = json.data;
        setActiveJob(job);
        if (
          job.status === 'COMPLETED' ||
          job.status === 'COMPLETED_WITH_ERRORS' ||
          job.status === 'FAILED'
        ) {
          done = true;
          showToast(`Import finished (${job.createdProducts} created, ${job.updatedProducts} updated)`);
          loadMetaAndJobs();
        }
      }
    } catch {
      setError('Network error while processing import batches');
    } finally {
      setProcessing(false);
    }
  };

  const handleRetryFailed = async (jobId: string) => {
    setError('');
    const res = await fetch('/api/admin/import/jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'retry-failed', jobId, categoryMap, sizeMap }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json?.error?.message || 'Retry failed');
      return;
    }
    const retryJobId = json.data.retryJobId;
    if (json.data.preview.validRows > 0) {
      await runBatchedImport(retryJobId);
    } else {
      setPreviewJobId(retryJobId);
      setPreview(json.data.preview);
      showToast('Retry preview generated — fix remaining errors before executing');
    }
  };

  const progressPct =
    activeJob && activeJob.validRows > 0
      ? Math.min(100, Math.round((activeJob.processedRows / activeJob.validRows) * 100))
      : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1D1D1F] dark:text-white">
            Bulk Product Import (CSV)
          </h1>
          <p className="text-xs text-[#6E6E73] dark:text-[#8E8E93] mt-0.5">
            Import or update 1,000–2,000+ clothing products with variant SKUs, stock, Google Drive/URL images &amp; validation
          </p>
        </div>

        <a
          href="/api/admin/import/template"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F] text-xs font-semibold hover:opacity-90 transition shadow-sm"
        >
          <Download className="w-3.5 h-3.5" />
          Download CSV Template
        </a>
      </div>

      {toast && (
        <div className="p-3.5 rounded-xl bg-emerald-500/12 border border-emerald-500/25 text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          {toast}
        </div>
      )}
      {error && (
        <div className="p-3.5 rounded-xl bg-red-500/12 border border-red-500/25 text-xs font-semibold text-red-600 dark:text-red-400 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" />
          {error}
        </div>
      )}

      {/* Step 1: Upload & Mode Config */}
      <div className="rounded-2xl border border-black/[0.07] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] p-6 shadow-sm space-y-5">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <FileSpreadsheet className="w-4 h-4 text-[#e00078]" />
          <span>Step 1 · Upload UTF-8 CSV &amp; Configure Import Mode</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-[#6E6E73]">Import Mode</label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as typeof mode)}
              className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2.5 bg-[#F5F5F7]/60 dark:bg-[#2C2C2E]"
            >
              <option value="UPSERT">Create or Update (Upsert)</option>
              <option value="CREATE_ONLY">Create New Products Only</option>
              <option value="UPDATE_ONLY">Update Existing Products Only</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-[#6E6E73]">
              Products per Batch
            </label>
            <select
              value={batchSize}
              onChange={(e) => setBatchSize(Number(e.target.value))}
              className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2.5 bg-[#F5F5F7]/60 dark:bg-[#2C2C2E]"
            >
              <option value={25}>25 products / batch</option>
              <option value={50}>50 products / batch (Recommended)</option>
              <option value={100}>100 products / batch</option>
            </select>
          </div>
          <div className="flex items-end pb-1">
            <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium">
              <input
                type="checkbox"
                checked={clearEmptyCells}
                onChange={(e) => setClearEmptyCells(e.target.checked)}
                className="rounded border-gray-300"
              />
              <span>Clear existing values if CSV cell is empty</span>
            </label>
          </div>
        </div>

        <label className="flex flex-col items-center justify-center border-2 border-dashed border-black/[0.15] dark:border-white/[0.18] rounded-2xl p-6 cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition">
          <Upload className="w-6 h-6 text-[#6E6E73] mb-1.5" />
          <span className="text-xs font-semibold">
            {fileName ? `Loaded: ${fileName} (${csvHeaders.length} columns)` : 'Click to select a UTF-8 CSV file'}
          </span>
          <span className="text-[11px] text-[#6E6E73] mt-0.5">
            One row per variant SKU · Supports commas, quotes, Google Drive &amp; public image URLs
          </span>
          <input type="file" accept=".csv,text/csv" onChange={handleFileChange} className="hidden" />
        </label>
      </div>

      {/* Step 2: Column Mapping */}
      {csvHeaders.length > 0 && (
        <div className="rounded-2xl border border-black/[0.07] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold">Step 2 · Auto-Detected Column Mapping</h2>
            <button
              type="button"
              onClick={runPreview}
              disabled={loadingPreview}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F] text-xs font-semibold hover:opacity-90 disabled:opacity-50"
            >
              {loadingPreview && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Validate &amp; Preview Import
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {csvHeaders.map((header) => (
              <div
                key={header}
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#F5F5F7]/70 dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.08]"
              >
                <span className="font-mono text-[11px] truncate max-w-[140px]" title={header}>
                  {header}
                </span>
                <select
                  value={columnMap[header] || ''}
                  onChange={(e) =>
                    setColumnMap((prev) => ({
                      ...prev,
                      [header]: e.target.value as CanonicalCsvField | '',
                    }))
                  }
                  className="border border-black/[0.1] dark:border-white/[0.12] rounded-lg px-2 py-1 bg-white dark:bg-[#2C2C2E] text-[11px] max-w-[155px]"
                >
                  <option value="">-- Ignore --</option>
                  {CANONICAL_PRODUCT_CSV_HEADERS.map((field) => (
                    <option key={field} value={field}>
                      {field}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Step 3: Preview, Category/Size Mapping & Confirm */}
      {preview && previewJobId && (
        <div className="rounded-2xl border border-black/[0.07] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold">Step 3 · Validation Preview &amp; Confirmation</h2>
            <div className="flex flex-wrap items-center gap-2">
              {preview.invalidRows > 0 && (
                <a
                  href={`/api/admin/import/jobs?jobId=${previewJobId}&format=errors-csv`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-red-500/30 text-red-600 dark:text-red-400 text-xs font-semibold hover:bg-red-500/10"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Rejected Rows CSV
                </a>
              )}
              <button
                type="button"
                disabled={preview.validRows === 0 || processing}
                onClick={() => runBatchedImport(previewJobId)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#e00078] text-white text-xs font-semibold hover:bg-[#b31265] disabled:opacity-40 shadow-sm"
              >
                {processing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                Confirm &amp; Start Import ({preview.validRows} rows)
              </button>
            </div>
          </div>

          {/* 10 Preview Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            {[
              { label: 'Total CSV Rows', val: preview.totalRows },
              { label: 'Unique Products', val: preview.uniqueProducts },
              { label: 'Total Variants', val: preview.totalVariants },
              { label: 'Valid Rows', val: preview.validRows },
              { label: 'Invalid Rows', val: preview.invalidRows },
              { label: 'Duplicate Rows', val: preview.duplicateRows },
              { label: 'Valid Image URLs', val: preview.validImages },
              { label: 'Invalid Image URLs', val: preview.failedImages },
              { label: 'New Products', val: preview.newProducts },
              { label: 'To Be Updated', val: preview.productsToUpdate },
            ].map((stat) => (
              <div
                key={stat.label}
                className="p-3 rounded-xl bg-[#F5F5F7]/80 dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.08]"
              >
                <p className="text-[10px] uppercase tracking-wider text-[#6E6E73] dark:text-[#8E8E93]">
                  {stat.label}
                </p>
                <p className="text-lg font-semibold mt-0.5">{stat.val}</p>
              </div>
            ))}
          </div>

          {/* Unmapped Categories Mapping Interface */}
          {preview.unmappedCategories.length > 0 && (
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 space-y-3 text-xs">
              <p className="font-semibold text-amber-800 dark:text-amber-300">
                Unrecognized Categories ({preview.unmappedCategories.length}) — Map or Create Before Importing
              </p>
              <div className="space-y-2">
                {preview.unmappedCategories.map((rawCat) => (
                  <div key={rawCat} className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] px-2.5 py-1 rounded bg-white dark:bg-black/40">
                      {rawCat}
                    </span>
                    <select
                      value={categoryMap[rawCat] || ''}
                      onChange={(e) =>
                        setCategoryMap((prev) => ({ ...prev, [rawCat]: e.target.value }))
                      }
                      className="border border-black/[0.15] rounded-lg px-2.5 py-1.5 bg-white dark:bg-[#2C2C2E]"
                    >
                      <option value="">-- Map to Existing Category --</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => handleCreateMissingCategory(rawCat)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1D1D1F] text-white text-[11px] font-semibold"
                    >
                      <Plus className="w-3 h-3" /> Approve &amp; Create
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={runPreview}
                className="px-4 py-1.5 rounded-full bg-amber-600 text-white text-[11px] font-semibold"
              >
                Re-Validate Preview
              </button>
            </div>
          )}

          {/* Unmapped Sizes Mapping Interface */}
          {preview.unmappedSizes.length > 0 && (
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 space-y-3 text-xs">
              <p className="font-semibold text-amber-800 dark:text-amber-300">
                Unrecognized Sizes ({preview.unmappedSizes.length}) — Map to Known Size Options
              </p>
              <div className="flex flex-wrap gap-3">
                {preview.unmappedSizes.map((rawSz) => (
                  <div key={rawSz} className="flex items-center gap-2">
                    <span className="font-mono text-[11px] px-2 py-1 rounded bg-white dark:bg-black/40">
                      {rawSz}
                    </span>
                    <select
                      value={sizeMap[rawSz] || ''}
                      onChange={(e) => setSizeMap((prev) => ({ ...prev, [rawSz]: e.target.value }))}
                      className="border border-black/[0.15] rounded-lg px-2 py-1 bg-white dark:bg-[#2C2C2E]"
                    >
                      <option value="">-- Map Size --</option>
                      {sizeOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={runPreview}
                className="px-4 py-1.5 rounded-full bg-amber-600 text-white text-[11px] font-semibold"
              >
                Re-Validate Preview
              </button>
            </div>
          )}

          {/* Preview Errors Table */}
          {preview.errors.length > 0 && (
            <div className="overflow-x-auto max-h-64 rounded-xl border border-black/[0.08] dark:border-white/[0.1]">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-black/[0.03] dark:bg-white/[0.04] text-[10px] uppercase text-[#6E6E73]">
                    <th className="p-2.5">Row</th>
                    <th className="p-2.5">Parent SKU</th>
                    <th className="p-2.5">Variant SKU</th>
                    <th className="p-2.5">Field</th>
                    <th className="p-2.5">Error Message</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                  {preview.errors.map((e, i) => (
                    <tr key={i}>
                      <td className="p-2.5 font-mono">{e.rowNumber}</td>
                      <td className="p-2.5 font-mono">{e.parentSku || '-'}</td>
                      <td className="p-2.5 font-mono">{e.variantSku || '-'}</td>
                      <td className="p-2.5 font-semibold">{e.field}</td>
                      <td className="p-2.5 text-red-600 dark:text-red-400">{e.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Active Import Progress */}
      {activeJob && (
        <div className="rounded-2xl border border-black/[0.07] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] p-6 shadow-sm space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#e00078]" />
              Background Import Progress · {activeJob.status}
            </span>
            <span className="font-mono font-semibold">
              {activeJob.processedRows} / {activeJob.validRows} rows ({progressPct}%)
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-black/[0.06] dark:bg-white/[0.1] overflow-hidden">
            <div
              className="h-full bg-[#e00078] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 pt-1 text-[11px] text-[#6E6E73] dark:text-[#A1A1A6]">
            <span>Products Created: <strong>{activeJob.createdProducts}</strong></span>
            <span>Products Updated: <strong>{activeJob.updatedProducts}</strong></span>
            <span>Variants Created: <strong>{activeJob.createdVariants}</strong></span>
            <span>Variants Updated: <strong>{activeJob.updatedVariants}</strong></span>
            <span>Valid Images: <strong>{activeJob.validImages}</strong></span>
            <span>Failed Images: <strong>{activeJob.failedImages}</strong></span>
          </div>
        </div>
      )}

      {/* Import History */}
      <div className="rounded-2xl border border-black/[0.07] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] p-6 shadow-sm space-y-4">
        <h2 className="text-sm font-semibold">Import Job History</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-black/[0.06] dark:border-white/[0.08] text-[10px] uppercase text-[#6E6E73]">
                <th className="p-3">File</th>
                <th className="p-3">Mode</th>
                <th className="p-3">Status</th>
                <th className="p-3">Progress</th>
                <th className="p-3">Products / Variants</th>
                <th className="p-3">Images</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              {jobs.map((j) => (
                <tr key={j.id}>
                  <td className="p-3 font-medium">{j.fileName}</td>
                  <td className="p-3 font-mono text-[11px]">{j.mode}</td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-black/[0.06] dark:bg-white/[0.08]">
                      {j.status}
                    </span>
                  </td>
                  <td className="p-3">
                    {j.processedRows} / {j.validRows} ({j.invalidRows} invalid)
                  </td>
                  <td className="p-3">
                    +{j.createdProducts} / ~{j.updatedProducts} prod · +{j.createdVariants} / ~{j.updatedVariants} var
                  </td>
                  <td className="p-3">
                    {j.validImages} ok · {j.failedImages} failed
                  </td>
                  <td className="p-3 text-right space-x-2 whitespace-nowrap">
                    {(j.invalidRows > 0 || j.failedImages > 0) && (
                      <>
                        <a
                          href={`/api/admin/import/jobs?jobId=${j.id}&format=errors-csv`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-black/[0.1] text-[11px]"
                        >
                          <Download className="w-3 h-3" /> Errors
                        </a>
                        <button
                          type="button"
                          onClick={() => handleRetryFailed(j.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-black/[0.1] text-[11px]"
                        >
                          <RotateCcw className="w-3 h-3" /> Retry
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
              {jobs.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-[#6E6E73]">
                    No import jobs yet. Upload a CSV file above to begin.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
