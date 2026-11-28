# Contexto

Antes, o POST /orders só respondia após o envio do E-mail (deixando-a lenta e dependente de um serviço externo). Além disso, uma única falha no E-mail derrubava o pedido todo, sendo que ele é algo secundário, que pode acontecer depois do pedido.

# Decisão

Decidimos que a API publica o pedido numa fila no Redis e um worker em outro container consome e envia o e-mail. Usando um LPUSH para publicar, e um BRPOP para consumir.

Escolhemos a lista pois era uma decisão superior nesse cenário à pub/sub, já que a lista fica armazenada até que seja retirada, permitindo que o worker possa parar (```docker compose stop worker```) enquanto a API ainda publica novos pedidos, resumindo seu consumo da lista após ser iniciado novamente. Além disso, a lista permite (por meio do BRPOP) que cada worker diferente receba apenas 1 pedido por vez para processar, garantindo que os dados não se dupliquem e que cada e-mail saia uma vez só.

Ademais, decidimos que a API só deveria conhecer a interface IOrderQueue, com sua implementação Redis sendo feita no container.ts, e o worker usa o mesmo container para o NotificationService.

# Consequências

## Positivo:

- A API responde significativamente mais rápido, sem esperar o E-mail.
- Falha ou queda do worker não afeta a API, e os pedidos ficam esperando na fila.
- Escalamento horizontal: Basta subir mais workers para processar E-mails mais rapidamente.

## Negativo:

- Serviços e processos extras para operar (Redis e worker).
- O E-mail passa a ser eventual, e a API não pode mais devolver o link de preview.
- Se o worker cair depois do BRPOP mas antes da mensagem ser enviada, a mensagem é completamente perdida.
- Se o pedido der certo, mas a publicação na fila falhar, o pedido fica sem E-mail.
- Somente uma tentativa: Se o envio falhar, o erro é logado e o e-mail não vai ser enviado.
- A fila existe em memória e é apagada após um ```docker compose down```
