# Simulador SAC e Price

Aplicacao web estatica em portugues para comparar financiamentos nos sistemas SAC e Price diretamente no navegador, sem dependencias externas e funcionando 100% offline.

## Diferenca pratica entre SAC e Price

No sistema **SAC** (Sistema de Amortizacao Constante), a parte da parcela que abate a divida e igual todos os meses. Como os juros incidem sobre um saldo devedor que cai mais rapido, a primeira parcela e mais alta e as seguintes diminuem ao longo do contrato.

No sistema **Price**, a parcela base (sem seguro e taxas) permanece fixa do inicio ao fim. Nos primeiros meses a maior parte do pagamento vai para juros e pouco reduz o saldo devedor. Em prazos longos, isso costuma resultar em um total de juros maior do que no SAC.

## Por que amortizar no prazo reduz tanto os juros

Quando voce faz uma amortizacao extraordinaria e escolhe **abater prazo**, o valor extra cai diretamente no saldo devedor e mantem a amortizacao mensal padrao. Isso elimina parcelas inteiras do fim do contrato e impede que juros continuem sendo calculados sobre esse saldo por varios anos.

Ja a opcao **reduzir prestacao** dilui o saldo restante pelo prazo que sobra, aliviando o orcamento mensal, mas economizando menos juros no acumulado total.

## Recursos

- Calculo mes a mes para SAC e Price com taxa anual ou mensal.
- Inclusao de seguro/taxa mensal opcional.
- Amortizacoes extras pontuais ou recorrentes com escolha entre abater prazo ou reduzir prestacao.
- Tres graficos SVG comparativos: evolucao da parcela, saldo devedor e proporcao principal vs juros.
- Exportacao da tabela selecionada em CSV compativel com planilhas e protecao contra formulas em celulas.

## Publicacao na Vercel e GitHub Pages

O projeto e composto apenas por HTML, CSS e JavaScript estaticos.

Na **Vercel**, o arquivo `vercel.json` na raiz ja configura os headers de seguranca HTTP (CSP restritiva, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, COOP e CORP). Basta importar o repositorio ou executar `vercel --prod` na pasta do projeto.

No **GitHub Pages**, ative a publicacao a partir do branch principal na raiz do repositorio.

## Verificacao

```bash
python3 tests/verify.py
```

## Licenca

MIT - 2026 Carlos.
