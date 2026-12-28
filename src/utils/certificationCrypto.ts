import crypto from 'node:crypto';

export interface JwkRecord {
  kty: string;
  use: 'sig';
  alg: 'RS256' | 'ES256';
  kid: string;
  status: 'active' | 'grace';
  createdAt: string;
  expiresAt?: string;
  publicJwk: Record<string, unknown>;
}

interface InternalSigningKey extends JwkRecord {
  privateKey: crypto.KeyObject;
  publicKey: crypto.KeyObject;
}

export interface ParRecord {
  requestUri: string;
  clientId: string;
  redirectUri: string;
  scope: string;
  codeChallenge: string;
  codeChallengeMethod: 'S256';
  state: string;
  certThumbprint: string | null;
  createdAt: number;
  expiresAt: number;
  used: boolean;
}

export interface RegisteredClient {
  clientId: string;
  clientName: string;
  softwareId: string;
  redirectUris: string[];
  grantTypes: string[];
  tokenEndpointAuthMethod: 'private_key_jwt' | 'tls_client_auth';
  tlsClientAuthSanDns?: string;
  certThumbprint: string | null;
  scopes: string[];
  registeredAt: string;
  ssaVerified: boolean;
}

export function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function base64UrlDecode(input: string): Buffer {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  return Buffer.from(normalized + pad, 'base64');
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Compute RFC 8705 X.509 certificate SHA-256 thumbprint (x5t#S256).
 * Accepts PEM certificate text, base64 DER, or raw identifier text for sandbox testing.
 */
export function computeCertThumbprintS256(certPemOrDer: string): string {
  const trimmed = certPemOrDer.trim();
  let derBytes: Buffer;
  const pemMatch = trimmed.match(/-----BEGIN CERTIFICATE-----([\s\S]+?)-----END CERTIFICATE-----/);
  if (pemMatch) {
    derBytes = Buffer.from(pemMatch[1].replace(/\s+/g, ''), 'base64');
  } else {
    derBytes = Buffer.from(trimmed, 'utf8');
  }
  const digest = crypto.createHash('sha256').update(derBytes).digest();
  return base64UrlEncode(digest);
}

export function computePkceChallengeS256(codeVerifier: string): string {
  const digest = crypto.createHash('sha256').update(codeVerifier, 'utf8').digest();
  return base64UrlEncode(digest);
}

export function verifyPkceS256(codeVerifier: string, expectedChallenge: string): boolean {
  if (!codeVerifier || codeVerifier.length < 43 || codeVerifier.length > 128) return false;
  const computed = computePkceChallengeS256(codeVerifier);
  return timingSafeEqualStr(computed, expectedChallenge);
}

function createEphemeralKeyEntry(alg: 'RS256' | 'ES256'): InternalSigningKey {
  const kid = `kronos-${alg.toLowerCase()}-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${crypto.randomBytes(3).toString('hex')}`;
  const { publicKey, privateKey } =
    alg === 'ES256'
      ? crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
      : crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });

  const exported = publicKey.export({ format: 'jwk' }) as Record<string, unknown>;
  return {
    kty: String(exported.kty || (alg === 'ES256' ? 'EC' : 'RSA')),
    use: 'sig',
    alg,
    kid,
    status: 'active',
    createdAt: new Date().toISOString(),
    publicJwk: {
      ...exported,
      kid,
      use: 'sig',
      alg,
    },
    privateKey,
    publicKey,
  };
}

export function signJwtWithKey(
  payload: Record<string, unknown>,
  privateKey: crypto.KeyObject,
  alg: 'RS256' | 'ES256',
  kid: string
): string {
  const headerB64 = base64UrlEncode(JSON.stringify({ alg, typ: 'JWT', kid }));
  const payloadB64 = base64UrlEncode(JSON.stringify(payload));
  const signingInput = `${headerB64}.${payloadB64}`;
  const signature =
    alg === 'ES256'
      ? crypto.sign('sha256', Buffer.from(signingInput, 'utf8'), { key: privateKey, dsaEncoding: 'ieee-p1363' })
      : crypto.sign('RSA-SHA256', Buffer.from(signingInput, 'utf8'), privateKey);
  return `${signingInput}.${base64UrlEncode(signature)}`;
}

export function verifyJwtWithKey(
  token: string,
  publicKey: crypto.KeyObject,
  alg: 'RS256' | 'ES256'
): { valid: boolean; header?: Record<string, unknown>; payload?: Record<string, unknown>; reason?: string } {
  const parts = token.split('.');
  if (parts.length !== 3) {
    return { valid: false, reason: 'Malformed JWT: expected 3 dot-separated segments.' };
  }
  try {
    const [headerB64, payloadB64, sigB64] = parts;
    const header = JSON.parse(base64UrlDecode(headerB64).toString('utf8')) as Record<string, unknown>;
    const payload = JSON.parse(base64UrlDecode(payloadB64).toString('utf8')) as Record<string, unknown>;
    if (header.alg !== alg) {
      return { valid: false, reason: `Unexpected algorithm "${String(header.alg)}" (expected ${alg}).` };
    }
    const signingInput = Buffer.from(`${headerB64}.${payloadB64}`, 'utf8');
    const sigBuf = base64UrlDecode(sigB64);
    const verified =
      alg === 'ES256'
        ? crypto.verify('sha256', signingInput, { key: publicKey, dsaEncoding: 'ieee-p1363' }, sigBuf)
        : crypto.verify('RSA-SHA256', signingInput, publicKey, sigBuf);
    if (!verified) {
      return { valid: false, reason: 'JWT cryptographic signature verification failed.' };
    }
    const nowSec = Math.floor(Date.now() / 1000);
    if (typeof payload.exp === 'number' && payload.exp < nowSec) {
      return { valid: false, reason: 'JWT token has expired.' };
    }
    return { valid: true, header, payload };
  } catch (err: any) {
    return { valid: false, reason: err?.message || 'Failed to parse JWT.' };
  }
}

export class FapiCryptoEngine {
  private keys: InternalSigningKey[] = [];
  private parStore = new Map<string, ParRecord>();
  private clients = new Map<string, RegisteredClient>();

  constructor() {
    this.keys = [createEphemeralKeyEntry('ES256'), createEphemeralKeyEntry('RS256')];
  }

  getActiveKey(alg: 'RS256' | 'ES256' = 'ES256'): InternalSigningKey {
    const active = this.keys.find((k) => k.alg === alg && k.status === 'active');
    if (active) return active;
    const created = createEphemeralKeyEntry(alg);
    this.keys.unshift(created);
    return created;
  }

  getJwksDocument(): { keys: Record<string, unknown>[]; metadata: { activeCount: number; graceCount: number; rotationPolicy: string } } {
    const now = Date.now();
    this.keys = this.keys.filter((k) => k.status === 'active' || !k.expiresAt || Date.parse(k.expiresAt) > now);
    const activeCount = this.keys.filter((k) => k.status === 'active').length;
    const graceCount = this.keys.filter((k) => k.status === 'grace').length;
    return {
      keys: this.keys.map((k) => ({ ...k.publicJwk, status: k.status })),
      metadata: {
        activeCount,
        graceCount,
        rotationPolicy: 'Automated 30-day rotation with 48-hour grace window (RFC 7517 / FAPI 2.0)',
      },
    };
  }

  rotateKeys(alg: 'RS256' | 'ES256' | 'BOTH' = 'BOTH'): { rotatedKids: string[]; retiredKids: string[] } {
    const targets: ('RS256' | 'ES256')[] = alg === 'BOTH' ? ['ES256', 'RS256'] : [alg];
    const graceExpiry = new Date(Date.now() + 48 * 3600 * 1000).toISOString();
    const rotatedKids: string[] = [];
    const retiredKids: string[] = [];

    for (const target of targets) {
      for (const existing of this.keys) {
        if (existing.alg === target && existing.status === 'active') {
          existing.status = 'grace';
          existing.expiresAt = graceExpiry;
          retiredKids.push(existing.kid);
        }
      }
      const fresh = createEphemeralKeyEntry(target);
      this.keys.unshift(fresh);
      rotatedKids.push(fresh.kid);
    }

    // Bound memory to last 8 keys
    if (this.keys.length > 8) {
      this.keys.length = 8;
    }
    return { rotatedKids, retiredKids };
  }

  signAccessToken(params: {
    subject: string;
    clientId: string;
    scope: string;
    tenantId: string;
    certThumbprint: string | null;
    ttlSeconds?: number;
  }): { accessToken: string; kid: string; jti: string; expiresIn: number; cnf: { 'x5t#S256': string } | null } {
    const key = this.getActiveKey('ES256');
    const nowSec = Math.floor(Date.now() / 1000);
    const expiresIn = Math.min(3600, Math.max(60, params.ttlSeconds ?? 900));
    const jti = `jti_${crypto.randomBytes(8).toString('hex')}`;
    const cnf = params.certThumbprint ? { 'x5t#S256': params.certThumbprint } : null;

    const payload: Record<string, unknown> = {
      iss: 'https://mtls.auth.aibanking.dev',
      aud: 'https://api.aibanking.dev',
      sub: params.subject,
      client_id: params.clientId,
      tenant_id: params.tenantId,
      scope: params.scope,
      jti,
      iat: nowSec,
      nbf: nowSec,
      exp: nowSec + expiresIn,
      ...(cnf ? { cnf } : {}),
    };

    const accessToken = signJwtWithKey(payload, key.privateKey, key.alg, key.kid);
    return { accessToken, kid: key.kid, jti, expiresIn, cnf };
  }

  verifyMtlsBoundToken(
    accessToken: string,
    presentedCertPemOrDer: string | null
  ): { valid: boolean; reason?: string; thumbprintMatch: boolean; expectedThumbprint?: string; presentedThumbprint?: string; claims?: Record<string, unknown> } {
    const headerPart = accessToken.split('.')[0];
    if (!headerPart) {
      return { valid: false, thumbprintMatch: false, reason: 'Invalid token format.' };
    }
    let kid = '';
    try {
      const h = JSON.parse(base64UrlDecode(headerPart).toString('utf8'));
      kid = String(h.kid || '');
    } catch {
      return { valid: false, thumbprintMatch: false, reason: 'Invalid JWT header encoding.' };
    }
    const matchedKey = this.keys.find((k) => k.kid === kid);
    if (!matchedKey) {
      return { valid: false, thumbprintMatch: false, reason: `Signing key "${kid}" not found in JWKS.` };
    }
    const verified = verifyJwtWithKey(accessToken, matchedKey.publicKey, matchedKey.alg);
    if (!verified.valid || !verified.payload) {
      return { valid: false, thumbprintMatch: false, reason: verified.reason };
    }
    const cnf = verified.payload.cnf as { 'x5t#S256'?: string } | undefined;
    const expectedThumbprint = cnf?.['x5t#S256'];
    if (!expectedThumbprint) {
      return {
        valid: false,
        thumbprintMatch: false,
        reason: 'Token lacks RFC 8705 cnf.x5t#S256 certificate binding claim.',
        claims: verified.payload,
      };
    }
    if (!presentedCertPemOrDer) {
      return {
        valid: false,
        thumbprintMatch: false,
        expectedThumbprint,
        reason: 'Missing client X.509 certificate for mTLS proof-of-possession check.',
        claims: verified.payload,
      };
    }
    const presentedThumbprint = computeCertThumbprintS256(presentedCertPemOrDer);
    const thumbprintMatch = timingSafeEqualStr(expectedThumbprint, presentedThumbprint);
    return {
      valid: thumbprintMatch,
      thumbprintMatch,
      expectedThumbprint,
      presentedThumbprint,
      claims: verified.payload,
      reason: thumbprintMatch ? undefined : 'Presented client certificate thumbprint does not match token cnf.x5t#S256.',
    };
  }

  createParRequest(input: {
    clientId: string;
    redirectUri: string;
    scope: string;
    codeChallenge: string;
    codeChallengeMethod: string;
    state?: string;
    certPem?: string | null;
  }): { ok: boolean; error?: string; record?: ParRecord; expiresIn?: number } {
    if (!input.clientId?.trim()) {
      return { ok: false, error: 'client_id is required.' };
    }
    if (!input.redirectUri || !/^https:\/\//i.test(input.redirectUri)) {
      return { ok: false, error: 'redirect_uri must use HTTPS.' };
    }
    if (input.codeChallengeMethod !== 'S256' || !input.codeChallenge || input.codeChallenge.length < 43) {
      return { ok: false, error: 'FAPI 2.0 requires PKCE code_challenge_method=S256 and a valid SHA-256 challenge.' };
    }
    const requestUri = `urn:ietf:params:oauth:request_uri:${base64UrlEncode(crypto.randomBytes(18))}`;
    const now = Date.now();
    const record: ParRecord = {
      requestUri,
      clientId: input.clientId.trim(),
      redirectUri: input.redirectUri.trim(),
      scope: input.scope?.trim() || 'openid read:accounts',
      codeChallenge: input.codeChallenge.trim(),
      codeChallengeMethod: 'S256',
      state: input.state?.trim() || crypto.randomBytes(8).toString('hex'),
      certThumbprint: input.certPem ? computeCertThumbprintS256(input.certPem) : null,
      createdAt: now,
      expiresAt: now + 90_000,
      used: false,
    };
    this.parStore.set(requestUri, record);
    if (this.parStore.size > 500) {
      const oldest = this.parStore.keys().next().value;
      if (oldest) this.parStore.delete(oldest);
    }
    return { ok: true, record, expiresIn: 90 };
  }

  exchangeParWithPkce(input: {
    requestUri: string;
    codeVerifier: string;
    tenantId?: string;
    certPem?: string | null;
  }) {
    const record = this.parStore.get(input.requestUri);
    if (!record) {
      return { ok: false, error: 'PAR request_uri not found or expired.' };
    }
    if (record.used) {
      return { ok: false, error: 'PAR request_uri has already been consumed (replay blocked).' };
    }
    if (Date.now() > record.expiresAt) {
      return { ok: false, error: 'PAR request_uri has expired (90s TTL exceeded).' };
    }
    if (!verifyPkceS256(input.codeVerifier, record.codeChallenge)) {
      return { ok: false, error: 'PKCE S256 code_verifier does not match pushed code_challenge.' };
    }

    const presentedThumbprint = input.certPem ? computeCertThumbprintS256(input.certPem) : null;
    if (record.certThumbprint && (!presentedThumbprint || !timingSafeEqualStr(record.certThumbprint, presentedThumbprint))) {
      return { ok: false, error: 'Client mTLS certificate does not match the certificate bound to the PAR request.' };
    }

    record.used = true;
    const issued = this.signAccessToken({
      subject: `svc:${record.clientId}`,
      clientId: record.clientId,
      scope: record.scope,
      tenantId: input.tenantId || 'tenant_sandbox_001',
      certThumbprint: presentedThumbprint || record.certThumbprint,
      ttlSeconds: 900,
    });

    return {
      ok: true,
      token_type: 'Bearer',
      access_token: issued.accessToken,
      expires_in: issued.expiresIn,
      scope: record.scope,
      kid: issued.kid,
      jti: issued.jti,
      cnf: issued.cnf,
      token_binding: issued.cnf ? 'mTLS x5t#S256' : 'bearer-unscoped',
    };
  }

  /**
   * Generates a valid signed Software Statement Assertion (SSA JWT) using the active platform key for sandbox DCR testing.
   */
  mintSampleSsaJwt(params: { clientName: string; softwareId: string; redirectUri: string; scopes: string[] }): string {
    const key = this.getActiveKey('RS256');
    const nowSec = Math.floor(Date.now() / 1000);
    return signJwtWithKey(
      {
        iss: 'https://directory.openbanking.org.uk',
        iat: nowSec,
        exp: nowSec + 3600,
        jti: `ssa_${crypto.randomBytes(6).toString('hex')}`,
        software_id: params.softwareId,
        software_client_name: params.clientName,
        software_redirect_uris: [params.redirectUri],
        software_scopes: params.scopes,
        org_status: 'ACTIVE',
      },
      key.privateKey,
      key.alg,
      key.kid
    );
  }

  registerDynamicClient(input: {
    softwareStatementJwt: string;
    tokenEndpointAuthMethod?: 'private_key_jwt' | 'tls_client_auth';
    tlsClientAuthSanDns?: string;
    certPem?: string | null;
  }): { ok: boolean; error?: string; client?: RegisteredClient } {
    if (!input.softwareStatementJwt || typeof input.softwareStatementJwt !== 'string') {
      return { ok: false, error: 'software_statement JWT is required by RFC 7591 / OBIE DCR.' };
    }

    const parts = input.softwareStatementJwt.split('.');
    if (parts.length !== 3) {
      return { ok: false, error: 'Malformed software_statement JWT.' };
    }

    let header: Record<string, unknown>;
    try {
      header = JSON.parse(base64UrlDecode(parts[0]).toString('utf8'));
    } catch {
      return { ok: false, error: 'Unparseable software_statement header.' };
    }

    const kid = String(header.kid || '');
    const key = this.keys.find((k) => k.kid === kid);
    if (!key) {
      return { ok: false, error: `SSA signing key "${kid}" is not trusted by this JWKS.` };
    }
    const verified = verifyJwtWithKey(input.softwareStatementJwt, key.publicKey, key.alg);
    if (!verified.valid || !verified.payload) {
      return { ok: false, error: verified.reason || 'Invalid SSA signature.' };
    }

    const payload = verified.payload;
    const redirectUris = Array.isArray(payload.software_redirect_uris)
      ? (payload.software_redirect_uris as string[]).filter((u) => typeof u === 'string' && /^https:\/\//i.test(u))
      : [];
    if (redirectUris.length === 0) {
      return { ok: false, error: 'SSA must include at least one HTTPS redirect URI.' };
    }

    const clientId = `kronos_dcr_${crypto.randomBytes(8).toString('hex')}`;
    const client: RegisteredClient = {
      clientId,
      clientName: String(payload.software_client_name || 'Registered Open Banking App'),
      softwareId: String(payload.software_id || `sw_${crypto.randomBytes(4).toString('hex')}`),
      redirectUris,
      grantTypes: ['authorization_code', 'client_credentials', 'refresh_token'],
      tokenEndpointAuthMethod: input.tokenEndpointAuthMethod || 'private_key_jwt',
      tlsClientAuthSanDns: input.tlsClientAuthSanDns,
      certThumbprint: input.certPem ? computeCertThumbprintS256(input.certPem) : null,
      scopes: Array.isArray(payload.software_scopes)
        ? (payload.software_scopes as string[])
        : ['openid', 'read:accounts'],
      registeredAt: new Date().toISOString(),
      ssaVerified: true,
    };

    this.clients.set(clientId, client);
    return { ok: true, client };
  }

  listClients(): RegisteredClient[] {
    return Array.from(this.clients.values());
  }
}
