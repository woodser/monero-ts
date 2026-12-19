import fs from "fs";
import { Buffer } from "buffer";

const fileNames = ["./build/monero.js"];
const compress = process.env.MONERO_TS_WASM_COMPRESS === "1";

const postprocess = async (fileName) => {
  // read input file
  const source = await fs.promises.readFile(fileName, "utf8");

  // do not recompress again
  if (source.includes("DecompressionStream")) {
    console.log(`Skipping already compressed file ${fileName}`);
    return;
  }

  // keep the wasm uncompressed by default so ahead-of-time compilers can detect it
  if (!compress) {
    console.log(`Keeping ${fileName} uncompressed for ahead-of-time compilation`);
    return;
  }

  // find wasmBinaryFile base64 string
  const match = source.match(/f=\"data:application\/octet-stream;base64,(.+?(?=\"))/gm);
  if (!match?.length) {
    console.log(`Skipping ${fileName}. wasmBinaryFile not base64 encoded`);
    return;
  }
  const b64 = match[0].split('f="data:application/octet-stream;base64,')[1];
  const buf = Buffer.from(b64, 'base64');

  // compress wasmBinaryFile
  const compression = new CompressionStream("gzip");
  const compressedStream = new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array(buf));
      controller.close();
    },
  }).pipeThrough(compression);
  const compressedData = await new Response(compressedStream).arrayBuffer();

  // convert compressed wasmBinaryFile to base64
  const cb64 = Buffer.from(compressedData).toString("base64");

  // replace wasmBinaryFile with compressed wasmBinaryFile and add extra code to decompress it
  const replaced = source
    .replace(b64, cb64)
    .replace(
      "return intArrayFromBase64(filename.slice(dataURIPrefix.length))",
      'const data=filename.slice(dataURIPrefix.length);if(data.startsWith("AGFzbQ"))return intArrayFromBase64(data);else{const bin=intArrayFromBase64(data);const ds = new DecompressionStream("gzip");const decompressedStream = new ReadableStream({start(controller){controller.enqueue(bin);controller.close();}}).pipeThrough(ds);return (new Response(decompressedStream)).arrayBuffer();}'
    );

  // write output file
  await fs.promises.writeFile(fileName, replaced);
}

for (const fileName of fileNames) {
  await postprocess(fileName);
}