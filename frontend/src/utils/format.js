export function formatINR(amount) {
  const n = Number(amount) || 0;
  if (n >= 10000000) {
    return `₹${(n / 10000000).toFixed(2).replace(/\.00$/, '')} Cr`;
  }
  if (n >= 100000) {
    return `₹${(n / 100000).toFixed(2).replace(/\.00$/, '')} Lakh`;
  }
  return `₹${n.toLocaleString('en-IN')}`;
}

export function formatExactINR(amount) {
  const n = Number(amount) || 0;
  return `₹${n.toLocaleString('en-IN')}`;
}

export function formatPriceLabel(property) {
  if (!property) return '—';
  if (property.listingType === 'sale') {
    return formatINR(property.salePrice);
  }
  return `${formatExactINR(property.rentAmount)}/mo`;
}

export function formatDate(dateVal) {
  if (!dateVal) return '—';
  return new Date(dateVal).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(dateVal) {
  if (!dateVal) return '—';
  return new Date(dateVal).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getDashboardPath(role) {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'owner') return '/dashboard/owner';
  return '/dashboard/tenant';
}
