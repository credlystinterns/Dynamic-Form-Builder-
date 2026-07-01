/**
 * Replace {{search}} and {{fieldName}} placeholders in a string.
 * For JSON payload: values are JSON-stringified.
 * For URL: values are URL-encoded for safe use in query strings.
 */
function replacePlaceholders(str, { search = '', formValues = {} }, { jsonValues = true, urlEncode = false } = {}) {
  if (!str || typeof str !== 'string') return str;
  let out = str;
  const searchStr = String(search ?? '');
  const searchReplacement = urlEncode ? encodeURIComponent(searchStr) : (jsonValues ? JSON.stringify(search) : searchStr);
  out = out.replace(/\{\{search\}\}/g, () => searchReplacement);
  Object.keys(formValues || {}).forEach((key) => {
    const val = formValues[key];
    const re = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
    const raw = val !== undefined && val !== null ? String(val) : '';
    const replacement = urlEncode ? encodeURIComponent(raw) : (jsonValues ? JSON.stringify(raw) : raw);
    out = out.replace(re, () => replacement);
  });
  return out;
}

/**
 * Resolve API payload - replace {{search}} and {{fieldName}} placeholders
 */
export function resolvePayload(payloadStr, { search = '', formValues = {} }) {
  if (!payloadStr?.trim()) return {};
  try {
    const str = replacePlaceholders(payloadStr.trim(), { search, formValues }, { jsonValues: true });
    return JSON.parse(str);
  } catch {
    return {};
  }
}

/**
 * Fetch options from API. Returns { options, ok } - ok is true when status 200.
 */
export async function fetchApiOptions(node, { search = '', formValues = {} }) {
  const method = (node.apiMethod || 'GET').toUpperCase();
  const endpoint = (node.apiEndpoint || '').trim();
  if (!endpoint) return { options: [], ok: false };

  const payload = resolvePayload(node.apiPayload || '{}', { search, formValues });

  try {
    let url = replacePlaceholders(endpoint, { search, formValues }, { jsonValues: false, urlEncode: true });
    const fetchOptions = { method };

    if (method === 'GET') {
      const params = new URLSearchParams();
      Object.entries(payload).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') params.append(k, String(v));
      });
      const queryFromPayload = params.toString();
      if (queryFromPayload) {
        url += (url.includes('?') ? '&' : '?') + queryFromPayload;
      }
    } else {
      fetchOptions.headers = { 'Content-Type': 'application/json' };
      fetchOptions.body = JSON.stringify(payload);
    }

    const res = await fetch(url, fetchOptions);
    const data = await res.json();
    const arr = Array.isArray(data) ? data : (data?.data ?? data?.results ?? []);
    if (!Array.isArray(arr)) return { options: [], ok: res.ok };
    const options = arr.map((o) => (o && o.label != null && o.value != null ? o : { label: String(o?.value ?? o?.label ?? o ?? ''), value: o?.value ?? o?.label ?? o ?? '' }));
    return { options, ok: res.ok };
  } catch (e) {
    console.warn('API options fetch failed:', e);
    return { options: [], ok: false };
  }
}

/** Build cache key from params - same params = same request */
export function getApiOptionsCacheKey(node, { search = '', formValues = {} }) {
  const resolvedEndpoint = replacePlaceholders((node.apiEndpoint || '').trim(), { search, formValues }, { jsonValues: false, urlEncode: true });
  const payload = resolvePayload(node.apiPayload || '{}', { search, formValues });
  return JSON.stringify({ url: resolvedEndpoint, payload });
}
