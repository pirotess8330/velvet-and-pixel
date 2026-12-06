export function inCidr(address, cidr) {
  const [network, bits] = cidr.split('/');
  const width = Number(bits);
  if (!Number.isInteger(width) || width < 0 || width > 32) return false;
  const number = (s) => {
    const parts = s.split('.');
    if (parts.length !== 4 || parts.some((v) => !/^\d{1,3}$/.test(v) || Number(v) > 255))
      return null;
    return parts.reduce((n, v) => (n * 256 + Number(v)) >>> 0, 0);
  };
  const a = number(address),
    b = number(network);
  if (a === null || b === null) return false;
  const mask = width === 0 ? 0 : (0xffffffff << (32 - width)) >>> 0;
  return (a & mask) >>> 0 === (b & mask) >>> 0;
}
