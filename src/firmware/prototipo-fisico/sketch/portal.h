#pragma once

// Pagina do portal de configuracao do Wi-Fi. A rede do portal (AP NOME_AP_PORTAL, com
// SENHA_AP_PORTAL) e ligada e desligada por rede.cpp (alternaPortal); este modulo cuida so do
// que roda dentro dela:
//   - DNS cativo: responde o IP do portal para qualquer nome;
//   - servidor web na porta 80: a pagina lista as redes encontradas (busca em segundo plano) com
//     o que e compativel (2,4 GHz, senha simples) e o que nao e (corporativa, WEP/WPA), recebe a
//     rede e a senha e comeca o teste (iniciaTesteRede, rede.h); a pagina /status mostra o
//     progresso Wi-Fi -> IP -> plataforma e em qual etapa a falha aconteceu (SP05, RF03);
//   - seguranca: so atende pela rede do portal (nunca pela rede do predio durante o teste), e todo
//     pedido que altera algo leva o codigo da sessao (tokenPortal), que muda a cada abertura;
//   - qualquer outro endereco http:// (inclusive os testes de internet do Android e do iOS)
//     recebe um redirect para a pagina, o que faz o celular mostrar o aviso "entrar na rede".
//     Paginas https nao sao redirecionadas.
// A pagina e enviada em pedacos (chunked) a partir de um buffer fixo, sem montar uma String
// grande no heap.

void iniciaPaginaPortal();   // DNS, servidor web e primeira busca de redes
void paraPaginaPortal();     // desliga o DNS e o servidor e libera a lista de redes
void atendePaginaPortal();   // no loop(), com o portal aberto: atende um pedido HTTP pendente
