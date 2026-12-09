-- Metrik baseline Fase 0 — jalankan pada database dsi_purchase.
-- Semua query hanya membaca. Ganti interval sesuai kebutuhan pilot.

-- 1. Funnel purchase
SELECT status, input_method, count(*) AS total
FROM supplier_purchases
GROUP BY 1, 2
ORDER BY 1, 2;

-- 2. Waktu finalisasi (jam), hanya purchase yang sudah final
SELECT
  count(*) AS finalized,
  round(percentile_cont(0.5) WITHIN GROUP (
    ORDER BY extract(epoch FROM (finalized_at - created_at)) / 3600
  )::numeric, 2) AS median_hours,
  round(percentile_cont(0.95) WITHIN GROUP (
    ORDER BY extract(epoch FROM (finalized_at - created_at)) / 3600
  )::numeric, 2) AS p95_hours
FROM supplier_purchases
WHERE finalized_at IS NOT NULL;

-- 3. Item per purchase
SELECT
  round(avg(item_count), 2) AS avg_items,
  max(item_count) AS max_items
FROM (
  SELECT supplier_purchase_id, count(*) AS item_count
  FROM ai_purchase_items
  GROUP BY 1
) t;

-- 4. Status item AI
SELECT status, count(*) AS total
FROM ai_purchase_items
GROUP BY 1
ORDER BY 1;

-- 5. Sesi ukur
SELECT status, count(*) AS total
FROM measurement_sessions
GROUP BY 1
ORDER BY 1;

-- 6. Metode dan akurasi foto ukur
SELECT
  method,
  count(*) AS photos,
  round(avg(accuracy_pct)::numeric, 2) AS avg_accuracy_pct
FROM measurement_photos
GROUP BY 1
ORDER BY 1;

-- 7. Distribusi akurasi sesi selesai
SELECT
  count(*) AS completed_sessions,
  round(percentile_cont(0.5) WITHIN GROUP (ORDER BY accuracy_pct)::numeric, 2) AS median_accuracy_pct,
  round(percentile_cont(0.95) WITHIN GROUP (ORDER BY accuracy_pct)::numeric, 2) AS p95_accuracy_pct
FROM measurement_sessions
WHERE completed_at IS NOT NULL
  AND accuracy_pct IS NOT NULL;

-- 8. Waktu penyelesaian sesi ukur (menit)
SELECT
  round(percentile_cont(0.5) WITHIN GROUP (
    ORDER BY extract(epoch FROM (completed_at - created_at)) / 60
  )::numeric, 1) AS median_minutes,
  round(percentile_cont(0.95) WITHIN GROUP (
    ORDER BY extract(epoch FROM (completed_at - created_at)) / 60
  )::numeric, 1) AS p95_minutes
FROM measurement_sessions
WHERE completed_at IS NOT NULL;

-- 9. Aktivitas 30 hari terakhir
SELECT
  (SELECT count(*) FROM supplier_purchases WHERE created_at > now() - interval '30 days') AS purchases_30d,
  (SELECT count(*) FROM ai_purchase_items WHERE created_at > now() - interval '30 days') AS items_30d,
  (SELECT count(*) FROM measurement_sessions WHERE created_at > now() - interval '30 days') AS sessions_30d;
