#pragma once

// Pagina do portal de configuracao do Wi-Fi. A rede do portal (AP NOME_AP_PORTAL, com
// SENHA_AP_PORTAL) e ligada e desligada por rede.cpp (alternaPortal); este modulo cuida so do
// que roda dentro dela:
//   - DNS cativo: responde o IP do portal para qualquer nome;
//   - servidor web na porta 80: a pagina lista as redes encontradas (busca em segundo plano),
//     recebe a rede e a senha e entrega para salvaRedeWifi (rede.h);
//   - qualquer outro endereco http:// (inclusive os testes de internet do Android e do iOS)
//     recebe um redirect para a pagina, o que faz o celular mostrar o aviso "entrar na rede".
//     Paginas https nao sao redirecionadas.
// A pagina e enviada em pedacos (chunked) a partir de um buffer fixo, sem montar uma String
// grande no heap.

void iniciaPaginaPortal();   // DNS, servidor web e primeira busca de redes
void paraPaginaPortal();     // desliga o DNS e o servidor e libera a lista de redes
void atendePaginaPortal();   // no loop(), com o portal aberto: atende um pedido HTTP pendente
