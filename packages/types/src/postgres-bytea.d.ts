declare module 'postgres-bytea' {
  export type Bytea = Buffer | Uint8Array | string;
  type bytea = Bytea;
  export default bytea;
}
