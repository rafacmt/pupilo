/// <reference types="node" />
// The shared web code that mobile imports for its types reaches the server code and CSS modules; these let it type-check.
declare module '*.module.css' {
  const classes: Record<string, string>
  export default classes
}
