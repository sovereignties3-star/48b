
import { PQCAlgorithmDefinition } from './types';

export const PQC_ALGORITHMS: PQCAlgorithmDefinition[] = [
  {
    id: 'kyber',
    name: 'Kyber (KEM)',
    category: 'KEM',
    description: 'A lattice-based key encapsulation mechanism selected by NIST for standardization. Efficient and robust.',
    securityLevels: [
      { label: 'Kyber512', bits: 128, params: { k: 2, n: 256, q: 3329, eta1: 3, du: 10, dv: 4 } },
      { label: 'Kyber768', bits: 192, params: { k: 3, n: 256, q: 3329, eta1: 2, du: 10, dv: 4 } },
      { label: 'Kyber1024', bits: 256, params: { k: 4, n: 256, q: 3329, eta1: 2, du: 11, dv: 5 } },
    ],
    isRecommended: true,
    status: 'standard',
  },
  {
    id: 'dilithium',
    name: 'Dilithium (Signature)',
    category: 'Signature',
    description: 'A lattice-based digital signature algorithm selected by NIST for standardization. Strong security with efficient signing/verification.',
    securityLevels: [
      { label: 'Dilithium2', bits: 128, params: { k: 4, l: 4, eta: 2, beta: 78 } },
      { label: 'Dilithium3', bits: 192, params: { k: 6, l: 5, eta: 4, beta: 196 } },
      { label: 'Dilithium5', bits: 256, params: { k: 8, l: 7, eta: 2, beta: 245 } },
    ],
    isRecommended: true,
    status: 'standard',
  },
  {
    id: 'falcon',
    name: 'Falcon (Signature)',
    category: 'Signature',
    description: 'A lattice-based digital signature scheme known for its small signature sizes and strong security proofs.',
    securityLevels: [
      { label: 'Falcon512', bits: 128, params: { n: 512 } },
      { label: 'Falcon1024', bits: 256, params: { n: 1024 } },
    ],
    isRecommended: true,
    status: 'standard',
  },
  {
    id: 'sphincs+',
    name: 'SPHINCS+ (Signature)',
    category: 'Signature',
    description: 'A hash-based signature scheme. While larger key/signature sizes, it offers very strong security guarantees even against quantum computers.',
    securityLevels: [
      { label: 'SPHINCS+-128f', bits: 128, params: { n: 16, h: 64, d: 8, k: 14, w: 16 } },
      { label: 'SPHINCS+-256f', bits: 256, params: { n: 32, h: 68, d: 17, k: 14, w: 16 } },
    ],
    isRecommended: false,
    status: 'standard',
  },
  {
    id: 'aes-256-gcm',
    name: 'AES-256-GCM',
    category: 'Symmetric',
    description: 'Advanced Encryption Standard with Galois/Counter Mode. Often used for symmetric data encryption after a KEM exchange.',
    securityLevels: [
      { label: 'AES-256', bits: 256, params: {} },
    ],
    isRecommended: true,
    status: 'standard',
  },
  {
    id: 'sha3-256',
    name: 'SHA3-256',
    category: 'Hash',
    description: 'Keccak-based cryptographic hash function, part of the SHA-3 family, offering strong collision resistance.',
    securityLevels: [
      { label: 'SHA3-256', bits: 256, params: {} },
    ],
    isRecommended: true,
    status: 'standard',
  },
  {
    id: 'sha3-512',
    name: 'SHA3-512',
    category: 'Hash',
    description: 'Keccak-based cryptographic hash function, part of the SHA-3 family, offering enhanced collision resistance.',
    securityLevels: [
      { label: 'SHA3-512', bits: 512, params: {} },
    ],
    isRecommended: true,
    status: 'standard',
  },
  {
    id: 'pqc-hybrid-kem-x25519',
    name: 'PQC Hybrid KEM (Kyber768 + X25519)',
    category: 'KEM',
    description: 'Combines Kyber768 with classical ECDH (X25519) for added resilience, providing a fallback if PQC is broken.',
    securityLevels: [
      { label: 'Hybrid-192', bits: 192, params: { pqc: 'Kyber768', classic: 'X25519' } },
    ],
    isRecommended: true,
    status: 'experimental',
  }
];
