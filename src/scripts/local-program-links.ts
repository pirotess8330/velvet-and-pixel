const query = new URLSearchParams(location.search);
for (const link of document.querySelectorAll<HTMLAnchorElement>(
  "[data-program-inquiry]",
)) {
  const url = new URL(link.href);
  for (const key of [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_content",
    "utm_term",
  ]) {
    const value = query.get(key);
    if (value && value.length <= 160) url.searchParams.set(key, value);
  }
  link.href = url.pathname + url.search;
}
