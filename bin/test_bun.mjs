import assert from "node:assert/strict";
import moneroTs from "monero-ts";

// run the packed library in a standalone Bun executable
const daemon = await moneroTs.connectToDaemonRpc({
  cmd: [process.env.MONERO_BINS_DIR + "/monerod", "--regtest", "--offline", "--fixed-difficulty", "1",
        "--non-interactive", "--no-zmq", "--p2p-bind-ip", "127.0.0.1", "--rpc-ssl", "disabled",
        "--data-dir", "./test_regtest/bun", "--check-updates", "disabled", "--disable-dns-checkpoints"],
  proxyToWorker: false
});
try {
  const config = {networkType: "mainnet", regtest: true, proxyToWorker: false, password: "test"};
  const wallet = await moneroTs.createWalletFull(config);
  const address = await wallet.getPrimaryAddress();
  const [keysData, cacheData] = await wallet.getData();
  await wallet.close(false);

  // exercise both JSON and binary requests through the wasm bridge
  const server = await daemon.getRpcConnection();
  await server.sendJsonRequest("generateblocks", {wallet_address: address, amount_of_blocks: 2});
  const reopened = await moneroTs.openWalletFull({...config, keysData, cacheData, server});
  assert.equal(await reopened.getPrimaryAddress(), address);
  assert.equal(await reopened.getDaemonHeight(), await daemon.getHeight());
  await reopened.sync(0);
  assert.equal(await reopened.getHeight(), await daemon.getHeight());
  await reopened.close(false);
} finally {
  await daemon.stopProcess();
}
