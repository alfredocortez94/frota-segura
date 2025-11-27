# Guia de Implantação Local (Custo Zero)

Este guia explica como colocar o **Frota Segura** rodando em um computador da sua empresa para que todos na rede possam acessar, sem pagar mensalidade de nuvem.

## 1. Escolhendo o "Servidor"
Você não precisa comprar um servidor caro. Qualquer computador que fique ligado durante o horário de expediente serve.
*   **Requisitos**: Windows 10/11 ou Linux, 4GB RAM, Processador básico.
*   **Dica**: Se tiver um PC que fica sempre ligado (ex: recepção ou o seu próprio), use ele.

## 2. Preparando o Ambiente
No computador escolhido ("Servidor"):
1.  **Instale o Node.js**: Baixe a versão LTS em [nodejs.org](https://nodejs.org) e instale (next, next, finish).
2.  **Copie o Projeto**: Copie a pasta `Frota DPT` inteira para este computador (pode ser via Pen Drive ou Rede).

## 3. Rodando o Sistema Profissionalmente
Para não precisar ficar com a tela preta (terminal) aberta, vamos usar uma ferramenta chamada **PM2**. Ela faz o sistema rodar em segundo plano e ligar sozinho se o PC reiniciar.

1.  Abra o Terminal (PowerShell ou CMD) como Administrador.
2.  Instale o PM2:
    ```bash
    npm install -g pm2
    ```
3.  Entre na pasta do projeto:
    ```bash
    cd C:\Caminho\Para\Frota DPT
    ```
4.  Inicie o sistema:
    ```bash
    pm2 start server.js --name "frota-dpt"
    ```
5.  (Opcional) Configurar para iniciar com o Windows:
    ```bash
    pm2 startup
    pm2 save
    ```

## 4. Liberando Acesso na Rede (Firewall)
Para outros computadores acessarem, você precisa abrir a porta 3000 no Firewall do Windows.
1.  Menu Iniciar -> Digite "Firewall" -> "Windows Defender Firewall com Segurança Avançada".
2.  "Regras de Entrada" -> "Nova Regra".
3.  Tipo: **Porta**.
4.  TCP -> Portas locais específicas: **3000**.
5.  "Permitir a conexão".
6.  Nome: "Frota DPT Web".

## 5. Acessando de Outros Computadores
1.  Descubra o IP do Servidor:
    *   Abra o terminal e digite `ipconfig` (Windows) ou `ifconfig` (Linux/Mac).
    *   Procure por "Endereço IPv4" (ex: `192.168.1.15`).
2.  Nos outros computadores (ou celulares na Wi-Fi), abra o navegador e digite:
    *   `http://192.168.1.15:3000` (Substitua pelo IP correto).

## 6. Backup (Segurança)
O banco de dados é apenas um arquivo: `database/frota.db`.
*   **Como fazer backup**: Basta copiar esse arquivo para um Pen Drive ou Google Drive uma vez por semana.
*   **Fotos**: Copie também a pasta `public/uploads` (agora inclui fotos de multas e avarias).

## 7. Novas Funcionalidades (Atualização)
O sistema agora conta com:
*   **Gestão de Multas**: Controle completo de infrações.
*   **Controle de Acesso**: Perfis para Motoristas (acesso restrito) e Operadores/Admins.
*   **Gestão de Usuários**: Edição de perfis e redefinição de senhas.
*   **Responsividade**: Acesso facilitado via celular.

---
**Pronto!** Você tem um sistema profissional rodando localmente sem custo mensal.
