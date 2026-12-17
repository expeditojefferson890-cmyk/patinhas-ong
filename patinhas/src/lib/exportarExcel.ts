export function exportarParaExcel(dados: Record<string, unknown>[], nomeArquivo: string) {
  if (!dados || dados.length === 0) {
    alert('Não há dados disponíveis para exportar.');
    return;
  }

  // Pega os nomes das colunas automaticamente a partir do primeiro item
  const colunas = Object.keys(dados[0]);

  // Monta o cabeçalho
  const cabecalho = colunas.join(';');

  // Monta cada linha tratando textos, quebras de linha e valores vazios
  const linhas = dados.map((item) =>
    colunas
      .map((col) => {
        const valor = item[col];
        if (valor === null || valor === undefined) return '""';
        const textoLimpo = String(valor)
          .replace(/"/g, '""') // escapa aspas internas
          .replace(/(\r\n|\n|\r)/gm, ' '); // remove quebras de linha para não quebrar a tabela
        return `"${textoLimpo}"`;
      })
      .join(';')
  );

  // \uFEFF garante que o Excel reconheça acentos em português (UTF-8 BOM)
  const conteudoCsv = '\uFEFF' + [cabecalho, ...linhas].join('\n');

  const blob = new Blob([conteudoCsv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  const dataHoje = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.setAttribute('download', `${nomeArquivo}_${dataHoje}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
