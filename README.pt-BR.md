# Biblioteca TypeScript para Monero

Uma biblioteca TypeScript para criar aplicações Monero usando RPC ou vinculações WebAssembly ao [monero v0.18.5.4 'Fluorine Fermi'](https://github.com/monero-project/monero/tree/v0.18.5.4).

* Suporta carteiras no lado do cliente em Node.js e no navegador usando WebAssembly.
* Suporta clientes RPC de carteira e de daemon.
* Suporta carteiras multisig, somente leitura (view-only) e offline.
* Os tipos de carteira são intercambiáveis por seguirem uma [interface comum](https://woodser.github.io/monero-ts/typedocs/classes/MoneroWallet.html).
* Usa um [modelo de dados e uma especificação de API](https://woodser.github.io/monero-java/monero-spec.pdf) claramente definidos, pensados para serem intuitivos e robustos.
* [Consulte transações, transferências e saídas da carteira](docs/developer_guide/query_data_model.md) pelas suas propriedades.
* Busque e processe dados binários do daemon (por exemplo, blocos brutos).
* Receba notificações quando blocos forem adicionados à cadeia ou quando as carteiras sincronizarem, enviarem ou receberem.
* Mais de 300 testes Mocha aprovados.

## Arquitetura

<p align="center">
	<img width="85%" height="auto" src="https://raw.githubusercontent.com/woodser/monero-ts/master/docs/img/architecture.png"/><br>
	<i>Crie aplicações para navegador ou Node.js usando RPC ou vinculações WebAssembly ao <a href="https://github.com/monero-project/monero">monero-project/monero</a>. As implementações de carteira são intercambiáveis por seguirem uma interface comum, <a href="https://woodser.github.io/monero-ts/typedocs/classes/MoneroWallet.html">MoneroWallet.ts</a>.</i>
</p>

## Código de exemplo

```typescript
// import monero-ts (or import types individually)
import moneroTs from "monero-ts";

// connect to daemon
let daemon = await moneroTs.connectToDaemonRpc("http://localhost:28081");
let height = await daemon.getHeight();        // 1523651
let txsInPool = await daemon.getTxPool();     // get transactions in the pool

// create wallet from mnemonic phrase using WebAssembly bindings to monero-project
let walletFull = await moneroTs.createWalletFull({
  path: "sample_wallet_full",
  password: "supersecretpassword123",
  networkType: moneroTs.MoneroNetworkType.TESTNET,
  seed: "hefty value scenic...",
  restoreHeight: 573936,
  server: { // provide url or MoneroRpcConnection
    uri: "http://localhost:28081",
    username: "superuser",
    password: "abctesting123"
  }
});

// synchronize with progress notifications
await walletFull.sync(new class extends moneroTs.MoneroWalletListener {
  async onSyncProgress(height: number, startHeight: number, endHeight: number, percentDone: number, message: string) {
    // feed a progress bar?
  }
});

// synchronize in the background every 5 seconds
await walletFull.startSyncing(5000);

// receive notifications when funds are received, confirmed, and unlocked
let fundsReceived = false;
await walletFull.addListener(new class extends moneroTs.MoneroWalletListener {
  async onOutputReceived(output: moneroTs.MoneroOutputWallet) {
    let amount = output.getAmount();
    let txHash = output.getTx().getHash();
    let isConfirmed = output.getTx().getIsConfirmed();
    let isLocked = output.getTx().getIsLocked();
    fundsReceived = true;
  }
});

// connect to wallet RPC and open wallet
let walletRpc = await moneroTs.connectToWalletRpc("http://localhost:28084", "rpc_user", "abc123");
await walletRpc.openWallet("sample_wallet_rpc", "supersecretpassword123");
let primaryAddress = await walletRpc.getPrimaryAddress(); // 555zgduFhmKd2o8rPUz...
let balance = await walletRpc.getBalance();   // 533648366742
let txs = await walletRpc.getTxs();           // get transactions containing transfers to/from the wallet

// send funds from RPC wallet to WebAssembly wallet
let createdTx = await walletRpc.createTx({
  accountIndex: 0,
  address: await walletFull.getAddress(1, 0),
  amount: 250000000000n, // send 0.25 XMR (denominated in atomic units)
  relay: false // create transaction and relay to the network if true
});
let fee = createdTx.getFee(); // "Are you sure you want to send... ?"
await walletRpc.relayTx(createdTx); // relay the transaction

// recipient receives unconfirmed funds within 5 seconds
await new Promise(function(resolve) { setTimeout(resolve, 5000); });
assert(fundsReceived);

// save and close WebAssembly wallet
await walletFull.close(true);

// terminate any running resources (e.g. workers)
await moneroTs.shutdown();
```

## Documentação

* [TypeDocs](https://woodser.github.io/monero-ts/typedocs/)
* [Visão geral da API e do modelo com diagramas visuais](https://woodser.github.io/monero-java/monero-spec.pdf)
* [Criando carteiras](docs/developer_guide/creating_wallets.md)
* [O modelo de dados: blocos, transações, transferências e saídas](docs/developer_guide/data_model.md)
* [Obtendo transações, transferências e saídas](docs/developer_guide/query_data_model.md)
* [Enviando fundos](docs/developer_guide/sending_funds.md)
* [Carteiras multisig](docs/developer_guide/multisig_wallets.md)
* [Carteiras somente leitura e offline](docs/developer_guide/view_only_offline.md)
* [Gerenciador de conexões](docs/developer_guide/connection_manager.md)
* [HTTPS e certificados autoassinados](./docs/developer_guide/https_and_self_signed_certificates.md)
* [Usando o Tor](docs/developer_guide/tor.md)
* [Testes Mocha](src/test)
* [Instalando os pré-requisitos](docs/developer_guide/installing_prerequisites.md)
* [Primeiros passos, parte 1: criando uma aplicação Node.js](docs/developer_guide/getting_started_p1.md)
* [Primeiros passos, parte 2: criando uma aplicação web](docs/developer_guide/getting_started_p2.md)

## Projetos de exemplo

* [Aplicação Node.js de exemplo](https://github.com/woodser/xmr-sample-node)
* [Aplicação React de exemplo](https://github.com/woodser/xmr-sample-react)
* [Aplicação Next.js de exemplo](https://github.com/woodser/xmr-sample-next)
* [Aplicação Vite de exemplo](https://github.com/woodser/xmr-sample-vite)
* [Aplicação Webpack de exemplo](https://github.com/woodser/xmr-sample-webpack)
* [Aplicação Deno de exemplo](https://github.com/woodser/xmr-sample-deno)

## Projetos relacionados

* [monero-cpp](https://github.com/woodser/monero-cpp) - biblioteca correspondente em C++
* [monero-java](https://github.com/woodser/monero-java) - biblioteca correspondente em Java
* [haveno-ts](https://github.com/haveno-dex/haveno-ts) - usado para testar o Haveno e a sua biblioteca TypeScript

## Usando o monero-ts no seu projeto

1. `cd your_project` ou `mkdir your_project && cd your_project && npm init`
2. `npm install monero-ts`
3. Adicione `import moneroTs from "monero-ts"` ao código da sua aplicação (ou importe os tipos individualmente).

#### Executando em Node.js

Recomenda-se o Node 20 LTS. Como alternativa, o Node 16 e o 18 LTS funcionam usando a flag `--experimental-wasm-threads`.

#### Criando uma aplicação para navegador
1. Empacote o código da sua aplicação para um navegador. Veja [xmr-sample-webpack](https://github.com/woodser/xmr-sample-webpack) para um projeto de exemplo usando Webpack.
2. Copie os recursos de ./dist para o diretório de build da sua aplicação web.

#### Usando servidores RPC:
1. Baixe e instale a [Monero CLI](https://web.getmonero.org/downloads/).
2. Inicie o monerod, por exemplo: `./monerod --stagenet` (ou use um daemon remoto).
3. Inicie o monero-wallet-rpc, por exemplo: `./monero-wallet-rpc --daemon-address http://localhost:38081 --stagenet --rpc-bind-port 38084 --rpc-login rpc_user:abc123 --wallet-dir ./`

## Compilando os binários WebAssembly a partir do código-fonte

Este projeto usa WebAssembly para empacotar e executar o código-fonte do Monero em um navegador ou outro ambiente compatível com WebAssembly.

Os binários WebAssembly compilados estão versionados em ./dist por conveniência, mas esses arquivos podem ser compilados de forma independente a partir do código-fonte:

1. Instale e ative o emscripten.
	1. Clone o repositório do emscripten: `git clone https://github.com/emscripten-core/emsdk.git`
	2. `cd emsdk`
	3. `git pull && ./emsdk install 3.1.66 && ./emsdk activate 3.1.66 && source ./emsdk_env.sh`
	4. `export EMSCRIPTEN=path/to/emsdk/upstream/emscripten` (altere para o seu sistema)
2. Clone o repositório monero-ts: `git clone --recursive https://github.com/woodser/monero-ts.git`
3. `cd monero-ts`
4. `./bin/update_submodules.sh`
5. Compile o submódulo monero-cpp (localizado em ./external/monero-cpp) seguindo as [instruções](https://github.com/woodser/monero-cpp#using-monero-cpp-in-your-project) para o seu sistema. Isso garantirá que todas as dependências estejam instaladas. Certifique-se de instalar o unbound 1.19.0 no seu diretório inicial (`~/unbound-1.19.0`).
6. `./bin/build_all.sh` (instale as [dependências do monero-project](https://github.com/monero-project/monero#dependencies) conforme necessário para o seu sistema)

## Executando os testes

Os testes são executados automaticamente na CI. Para executá-los localmente, primeiro [compile a partir do código-fonte](#compilando-os-binários-webassembly-a-partir-do-código-fonte). Uma rede regtest é criada e iniciada automaticamente em ./test_regtest quando os testes são executados.

#### Executando os testes em Node.js

```sh
# run all tests
npm run test

# run tests by their description
npm run test -- --grep "Sample code demonstration"
```

#### Executando os testes em um navegador

1. Compile e sirva os testes do navegador: `./bin/build_dist.sh && ./bin/build_browser_tests.sh`
2. Em um terminal separado, inicie os servidores de teste: `./bin/start_browser_test_servers.sh`
3. Abra http://localhost:8080/tests.html

## Licença

Este projeto está licenciado sob a MIT.

## Doações

Se esta biblioteca foi valiosa para você, considere doar para apoiar o seu desenvolvimento contínuo.

<p align="center">
	<img src="donate.png" width="115" height="115"/><br>
	<code>46FR1GKVqFNQnDiFkH7AuzbUBrGQwz2VdaXTDD4jcjRE8YkkoTYTmZ2Vohsz9gLSqkj5EM6ai9Q7sBoX4FPPYJdGKQQXPVz</code>
</p>
