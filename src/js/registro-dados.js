

var BekaRegistro = (function () {
  'use strict';

  var AREAS = {
    saude: 'Saúde', trabalho: 'Trabalho', agenda: 'Agenda e tarefas', financeiro: 'Financeiro',
    projetos: 'Projetos', perfil: 'Perfil', email: 'E-mail', noticias: 'Notícias',
    memoria: 'Memória e conversas', beka: 'A Beka (configurações)', interface: 'Interface', sistema: 'Sistema'
  };

  var DICAS = {
    saude: 'Para um dia específico: ver_resumo_do_dia (inclui batimentos, pressão e calorias); treinos: listar_treinos.',
    trabalho: 'Ids para mudar metas, reuniões, clientes e relatórios: listar_trabalho. Tarefas do Dia: listar_tarefas_do_dia.',
    agenda: 'Eventos do Google não ficam guardados no app: use listar_eventos. Tarefas: listar_tarefas.',
    financeiro: 'Transações com id: listar_transacoes; totais: ver_resumo_financeiro; análise: analisar_financeiro.',
    projetos: 'Quadros e cards: listar_quadros e listar_cards.',
    email: 'Os e-mails em si não ficam guardados: use listar_emails.',
    noticias: 'Use listar_noticias e resumir_noticia.',
    memoria: 'Memória: ver_memoria; conversas antigas: buscar_conversas.'
  };

  function item(chave, onde, area, tipo, nome, desc, extra) {
    var o = { chave: chave, onde: onde, area: area, tipo: tipo, nome: nome, descricao: desc };
    if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
    return o;
  }
  var P = 'pagina', A = 'arquivo', E = 'estado', D = 'pasta', F = 'perfil';

  var ITENS = [

    item('hydration', E, 'saude', 'dado', 'Água de hoje', 'Quanto ela bebeu hoje e a meta do dia (ml).'),
    item('hydration_hist', A, 'saude', 'dado', 'Histórico de água', 'Água bebida por dia (ml).', { historico: true }),
    item('hidrat_hist', A, 'saude', 'dado', 'Histórico de água (tela de Hidratação)', 'Registros de água por dia da tela de Hidratação.', { historico: true }),
    item('hidrat_meta', A, 'saude', 'dado', 'Meta de água', 'Meta diária de água em ml.'),
    item('hydration_last_date', P, 'saude', 'sistema', 'Último dia da água', 'Controle da virada do dia da água.'),
    item('medications', E, 'saude', 'dado', 'Remédios', 'Lista de remédios com horário e se já tomou hoje.'),
    item('med_taken_hist', P, 'saude', 'dado', 'Histórico dos remédios', 'Remédios tomados em cada dia.', { historico: true }),
    item('med_last_date', P, 'saude', 'sistema', 'Último dia dos remédios', 'Controle da virada do dia dos remédios.'),
    item('treino_hist', A, 'saude', 'dado', 'Treinos', 'Exercícios por dia: grupos musculares ou esportes e intensidade.', { historico: true }),
    item('treino_tags_extra', A, 'saude', 'dado', 'Grupos de treino extras', 'Grupos musculares que ela criou no card de treino.'),
    item('sono_hist', A, 'saude', 'dado', 'Sono', 'Horas de sono por noite.', { historico: true }),
    item('sleep', E, 'saude', 'dado', 'Sono (card)', 'Estado do card de sono.'),
    item('peso_hist', A, 'saude', 'dado', 'Peso', 'Peso registrado por dia.', { historico: true }),
    item('mens_data', A, 'saude', 'dado', 'Ciclo menstrual', 'Início dos períodos e duração do ciclo.'),
    item('menstrual', E, 'saude', 'sistema', 'Ciclo (exemplo antigo)', 'Valor de exemplo que não é usado: o ciclo real está em mens_data.'),
    item('batimentos_hist', A, 'saude', 'dado', 'Batimentos', 'Medidas de batimentos (bpm) com data e hora.', { historico: true }),
    item('pressao_hist', A, 'saude', 'dado', 'Pressão arterial', 'Medidas de pressão (máxima/mínima) com data e hora.', { historico: true }),
    item('calorias_hist', A, 'saude', 'dado', 'Calorias avulsas', 'Calorias (kcal) registradas à mão, por dia.', { historico: true }),
    item('treino_meta', P, 'saude', 'dado', 'Meta de treinos', 'Meta de exercícios por semana, definida por ela (sem meta até ela escolher).'),
    item('calorias_meta', P, 'saude', 'dado', 'Meta de calorias', 'Meta diária de calorias em kcal (padrão 500).'),
    item('meditacao_hist', P, 'saude', 'dado', 'Meditação', 'Minutos de meditação por dia.', { historico: true }),
    item('ap_health_profile', P, 'saude', 'dado', 'Perfil de saúde', 'Dados do topo do Monitoramento (altura, objetivo etc.).'),
    item('weeklyData', E, 'saude', 'sistema', 'Dados da semana (exemplo)', 'Números de exemplo dos gráficos semanais.'),
    item('ap_health_card_order', P, 'saude', 'interface', 'Ordem dos cards da Saúde', 'Ordem dos cards.'),
    item('ap_health_card_layout', P, 'saude', 'interface', 'Colunas dos cards da Saúde', 'Disposição dos cards.'),
    item('saude_cards_hidden', P, 'saude', 'interface', 'Cards escondidos da Saúde', 'Cards fixos que ela tirou.'),
    item('saude_cards_hidden_pinned', P, 'saude', 'interface', 'Cards fixados da Saúde', 'Cards fixados.'),
    item('ap_health_widgets', P, 'saude', 'interface', 'Widgets da Saúde', 'Widgets opcionais ligados.'),

    item('ap_work_companies', P, 'trabalho', 'dado', 'Empresa e horário de trabalho',
      'Empresas onde ela trabalha, com o horário (períodos de trabalho e intervalos).', { esconder: ['salario'], ler: lerEmpresas }),
    item('ap_work_w_', P, 'trabalho', 'dado', 'Cards do Trabalho', 'Metas do mês, reuniões, clientes e relatórios.', { prefixo: true }),
    item('daily_tasks', A, 'trabalho', 'dado', 'Tarefas do Dia', 'Lista de tarefas com checkbox, por dia.', { historico: true }),
    item('recurring_tasks', A, 'trabalho', 'dado', 'Tarefas recorrentes', 'Tarefas que se repetem (diárias, em dias da semana ou do mês).'),
    item('beka_r_trab_date', P, 'trabalho', 'sistema', 'Aviso do Trabalho', 'Dia em que a Beka já deu o aviso do Trabalho.'),
    item('ap_work_card_order', P, 'trabalho', 'interface', 'Ordem dos cards do Trabalho', 'Ordem dos cards.'),
    item('ap_work_card_layout', P, 'trabalho', 'interface', 'Colunas dos cards do Trabalho', 'Disposição dos cards.'),
    item('trabalho_cards_hidden', P, 'trabalho', 'interface', 'Cards escondidos do Trabalho', 'Cards fixos que ela tirou.'),
    item('trabalho_cards_hidden_pinned', P, 'trabalho', 'interface', 'Cards fixados do Trabalho', 'Cards fixados.'),
    item('ap_work_widgets', P, 'trabalho', 'interface', 'Widgets do Trabalho', 'Widgets opcionais ligados.'),

    item('ap_rem', P, 'agenda', 'dado', 'Tarefas da Agenda', 'As tarefas (os antigos "lembretes") com data, hora e se estão feitas.'),
    item('ap_ev', P, 'agenda', 'dado', 'Eventos salvos só no app', 'Eventos que não estão no Google Agenda.'),
    item('ap_rt', P, 'agenda', 'dado', 'Rotinas de aviso', 'Avisos automáticos de água, pausa e remédio.'),
    item('ag_visao', P, 'agenda', 'interface', 'Visão da Agenda', 'Dia, semana ou mês, a última escolhida.'),

    item('ap_fin', P, 'financeiro', 'dado', 'Transações', 'Entradas e saídas com valor, data e categoria.', { historico: true }),
    item('ap_contas', P, 'financeiro', 'dado', 'Contas bancárias', 'Contas cadastradas no Financeiro (nome e saldo).', { esconder: ['numero', 'agencia', 'conta'] }),
    item('ap_fitids', P, 'financeiro', 'sistema', 'Extratos importados', 'Códigos dos lançamentos já importados de extrato (evita duplicar).'),
    item('ap_beka_fin', P, 'financeiro', 'dado', 'Análise financeira da Beka', 'Última análise do mês feita pela Beka.'),

    item('projects', E, 'projetos', 'dado', 'Projetos', 'Projetos com seus quadros de cards.'),
    item('kb_history', P, 'projetos', 'dado', 'Histórico dos quadros', 'O que foi movido ou concluído nos quadros.', { historico: true }),
    item('bk_proj_retrato', P, 'projetos', 'interface', 'Retrato dos projetos', 'Como os projetos estavam ontem, para o briefing contar o que mudou.'),
    item('bk_som', P, 'beka', 'config', 'Efeito sonoro nas ações', 'Toque curto quando a Beka muda algo na tela.'),
    item('bk_saida_som', P, 'beka', 'config', 'Saída de som da Beka', 'Por onde a voz e os sons da Beka saem (fone, caixinha ou o som do PC).'),
    item('ap_proj_order', P, 'projetos', 'interface', 'Ordem dos cards de Projetos', 'Ordem dos cards.'),
    item('ap_proj_layout', P, 'projetos', 'interface', 'Colunas dos cards de Projetos', 'Disposição dos cards.'),
    item('ap_proj_hidden', P, 'projetos', 'interface', 'Cards escondidos de Projetos', 'Cards fixos que ela tirou.'),
    item('ap_proj_hidden_pinned', P, 'projetos', 'interface', 'Cards fixados de Projetos', 'Cards fixados.'),
    item('ap_proj_widgets', P, 'projetos', 'interface', 'Widgets de Projetos', 'Widgets opcionais ligados.'),

    item('livros_lista', P, 'saude', 'sistema', 'Livros (aba removida)', 'Dados guardados da antiga aba Hobbies.'),
    item('esportes_lista', P, 'saude', 'sistema', 'Esportes (aba removida)', 'Dados guardados da antiga aba Hobbies.'),
    item('esportes_hist', P, 'saude', 'sistema', 'Histórico de esportes (aba removida)', 'Dados guardados da antiga aba Hobbies.'),

    item('ap_nome', P, 'perfil', 'dado', 'Nome', 'Como ela quer ser chamada.'),
    item('ap_fullname', P, 'perfil', 'dado', 'Nome completo', 'Nome completo (da conta Google).'),
    item('ap_idade', P, 'perfil', 'dado', 'Idade', 'Idade informada nas Configurações.'),
    item('ap_cidade', P, 'perfil', 'dado', 'Cidade', 'Cidade usada no clima.'),
    item('ap_email', P, 'perfil', 'dado', 'E-mail', 'E-mail da conta Google principal.'),
    item('ap_picture', P, 'perfil', 'interface', 'Foto do perfil', 'Endereço da foto da conta Google.'),
    item('bk_com_foto_pes', P, 'perfil', 'interface', 'Foto do perfil Pessoal (Comunicação)', 'Foto que a usuária escolheu para o perfil Pessoal; sem ela vale a da conta Google.'),
    item('bk_com_foto_pro', P, 'perfil', 'interface', 'Foto do perfil Profissional (Comunicação)', 'Foto que a usuária escolheu para o perfil Profissional; sem ela vale a da conta Google.'),

    item('ap_email_summary', P, 'email', 'dado', 'Resumo dos e-mails', 'Último resumo dos e-mails feito pela Beka.'),
    item('ap_email_summary_sig', P, 'email', 'sistema', 'Assinatura do resumo', 'Controle para não refazer o resumo à toa.'),
    item('bk_widgets', P, 'interface', 'interface', 'Widgets tirados da Home', 'Quais widgets (agenda, notícias, Spotify) você tirou da tela inicial.'),
    item('bk_widgets_pos', P, 'interface', 'interface', 'Lugar dos widgets da Home', 'Onde você arrastou cada widget.'),
    item('ap_email_filtro', P, 'email', 'interface', 'Filtro do card de e-mail', 'Filtro escolhido no card.'),
    item('bekaNewsCache', P, 'noticias', 'dado', 'Notícias guardadas', 'As notícias do Radar carregadas por último.'),

    item('memoria.md', D, 'memoria', 'dado', 'Memória de longo prazo', 'O que ela contou para a Beka guardar.', { ler: function () { return '(use ver_memoria)'; } }),
    item('conversas/', D, 'memoria', 'dado', 'Conversas', 'Histórico das conversas com a Beka.', { ler: function () { return '(use buscar_conversas)'; } }),
    item('memoria.json', D, 'memoria', 'legado', 'Memória antiga', 'Formato antigo da memória.'),
    item('memoria-migracao.json', D, 'memoria', 'sistema', 'Migração da memória', 'Registro da migração da memória.'),
    item('beka_memoria', P, 'memoria', 'legado', 'Memória antiga (página)', 'Formato antigo da memória.'),
    item('ap_chat', P, 'memoria', 'legado', 'Chat antigo', 'Últimas mensagens do formato antigo do chat.'),
    item('ap_msgs', P, 'memoria', 'legado', 'Mensagens antigas', 'Formato antigo do chat.'),
    item('bk_conversas_migrado', P, 'memoria', 'sistema', 'Migração das conversas', 'Marca de que o chat antigo já foi copiado.'),

    item('beka_model', P, 'beka', 'config', 'Modelo da Beka', 'Automático, sempre Haiku ou sempre Sonnet.'),
    item('voiceOut', P, 'beka', 'config', 'Voz ligada', 'Se as respostas são faladas.'),
    item('convMode', P, 'beka', 'config', 'Modo conversa', 'Conversa só por voz.'),
    item('bk_stt_provider', P, 'beka', 'config', 'Escuta', 'Quem transcreve a fala: ElevenLabs ao vivo ou Groq.'),
    item('bk_stt_reserva', P, 'beka', 'config', 'Escuta de reserva', 'Se a outra escuta assume quando a principal falha.'),
    item('bk_live_dictation', P, 'beka', 'config', 'Ditado ao vivo (antigo)', 'Escolha antiga da escuta.'),
    item('bk_stt_aviso', P, 'beka', 'sistema', 'Aviso da escuta', 'Último aviso de falha da escuta.'),
    item('bk_personalidade', P, 'beka', 'config', 'Personalidade (reserva)', 'Cópia da personalidade quando não há acesso a arquivos.'),
    item('personalidade.json', D, 'beka', 'config', 'Personalidade', 'Jeito da Beka (Configurações → Beca).'),
    item('bk_apresentacao', P, 'beka', 'config', 'Modo apresentação', 'Se a Beka mostra os dados enquanto fala.'),
    item('bk_reduzir_movimento', P, 'beka', 'config', 'Reduzir movimento', 'Apresentação só com aparecer e sumir.'),
    item('bk_ativacao', P, 'beka', 'config', 'Palavras de ativação', 'Se a Beka fica ouvindo "Ei, Beka" e "Bom dia, Beka".'),
    item('bk_palmas', P, 'beka', 'config', 'Duas palmas', 'Se duas palmas também chamam a Beka.'),
    item('bk_ativacao_modo', P, 'beka', 'config', 'Ativação antiga', 'Se a Beka usa o jeito antigo de ouvir a palavra de ativação ("Hey Beka").'),
    item('modelos/', D, 'beka', 'sistema', 'Modelo de voz local', 'Reconhecedor das palavras de ativação (baixado na primeira vez).'),
    item('bk_briefing_primeiro', P, 'beka', 'sistema', 'Último briefing completo', 'Retrato do último "Bom dia Beka" completo, para um novo pedido até 1 h depois contar só o que mudou.'),
    item('bk_proatividade', P, 'beka', 'config', 'Proatividade', 'Quais avisos a Beka dá sozinha, horários e limites.'),
    item('bk_proatividade_dia', P, 'beka', 'sistema', 'Avisos de hoje', 'O que a Beka já falou hoje, para não repetir.'),
    item('bk_proatividade_ultima', P, 'beka', 'sistema', 'Último aviso', 'Hora do último aviso, para respeitar o intervalo.'),
    item('bk_diag', P, 'beka', 'config', 'Diagnóstico', 'Avisos [Diag] do modo apresentação no console (bekaDiag(true) liga).'),
    item('bk_nao_perturbe', P, 'beka', 'config', 'Não perturbe', 'Até quando a Beka fica sem avisos.'),
    item('usage-config.json', D, 'beka', 'config', 'Ajustes do consumo', 'Cotação do dólar, limite do GNews, preços e recargas do Claude.'),
    item('usage-AAAA-MM.json', D, 'beka', 'dado', 'Consumo do mês', 'Gastos com Claude, voz e notícias.', { padrao: /^usage-\d{4}-\d{2}\.json$/, ler: function () { return '(use ver_consumo)'; } }),
    item('beka-cofre.json', F, 'beka', 'config', 'Cofre', 'Chaves e logins guardados criptografados.', { sensivel: true }),
    item('beka-voice-settings.json', F, 'beka', 'config', 'Configurações da voz', 'Provedor e voz escolhida.', { sensivel: true }),
    item('beka-google.json', F, 'beka', 'config', 'Client ID do Google', 'Identificação do app no Google.', { sensivel: true }),
    item('sp_client_id', P, 'beka', 'config', 'Client ID do Spotify', 'Identificação do app no Spotify.', { sensivel: true }),

    item('theme', P, 'interface', 'config', 'Tema', 'Claro ou escuro.'),
    item('ap_browser_pref', P, 'interface', 'config', 'Navegador para links', 'Em qual navegador os links abrem.'),
    item('settings_last_tab', P, 'interface', 'interface', 'Última aba das Configurações', 'Aba aberta por último.'),
    item('beka_pos', P, 'interface', 'interface', 'Posição da janela da Beka', 'Onde a janela flutuante ficou.'),
    item('beka_orb_corner', P, 'interface', 'interface', 'Canto da esfera', 'Em que canto a esfera fica.'),
    item('bk_clima_geo', P, 'interface', 'sistema', 'Local do clima', 'Coordenadas da cidade do clima.'),
    item('bk_clima_cache', P, 'interface', 'sistema', 'Clima guardado', 'Última previsão do tempo.'),

    item('bk_mig_', P, 'sistema', 'sistema', 'Migrações feitas', 'Marcas das migrações de dados já feitas.', { prefixo: true }),
    item('bs_projects', P, 'sistema', 'legado', 'Projetos (formato antigo)', 'Sobra da migração dos projetos.'),
    item('kb_data', P, 'sistema', 'legado', 'Kanban antigo', 'Quadro antigo do Trabalho (já migrado).'),
    item('kb_tags', P, 'sistema', 'legado', 'Etiquetas do Kanban antigo', 'Sobra da migração.'),
    item('kb_data.json', D, 'sistema', 'legado', 'Kanban antigo (arquivo)', 'Sobra da migração.'),
    item('ap_rem.json', D, 'sistema', 'legado', 'Tarefas antigas (arquivo)', 'Cópia antiga das tarefas.'),
    item('wk_tarefas.json', D, 'sistema', 'legado', 'Tarefas do Trabalho antigas', 'Formato antigo das Tarefas do Dia.'),
    item('elevenlabsApiKey', P, 'sistema', 'legado', 'Chave antiga da voz', 'Lugar antigo da chave (hoje no cofre).', { sensivel: true }),
    item('elevenlabsVoiceId', P, 'sistema', 'legado', 'Voz antiga', 'Lugar antigo da voz escolhida.'),
    item('hgWeatherKey', P, 'sistema', 'legado', 'Chave antiga do clima', 'Lugar antigo de uma chave.', { sensivel: true }),
    item('backup-*.json', D, 'sistema', 'sistema', 'Backups', 'Cópias de segurança feitas nas migrações (as de chaves são criptografadas).', { sensivel: true, padrao: /^backup-.+\.json$/ }),
    item('migracao-chaves.json', D, 'sistema', 'sistema', 'Migração das chaves', 'Registro da ida das chaves para o cofre.', { sensivel: true }),
    item('*.bak / *.tmp', D, 'sistema', 'sistema', 'Arquivos temporários', 'Cópias de segurança e gravações em andamento.', { padrao: /\.(bak|tmp)$/ }),
    item('perfil/', D, 'sistema', 'sistema', 'Perfil do app', 'Pasta interna do Electron (armazenamento, cofre).', { sensivel: true }),
    item('whatsapp/', D, 'sistema', 'sistema', 'Sessão do WhatsApp', 'Login do WhatsApp.', { sensivel: true })
  ];

  var IGNORAR_LS = ['bs_pomodoro', 'bs_habits', 'ap_hab', 'remedio_config', 'remedio_hist', 'beka_habits_asked',
    'beka_r_agua_ts', 'beka_r_med_date', 'beka_r_treino_date', 'beka_r_medit_date',
    'diario_notas', 'humor_hist', 'mood_hist', 'bs_mood', 'bs_scratch', 'beka_r_trab_date'];

  function chaveNaPagina(it) { return it.onde === E ? 'bs_' + it.chave : it.chave; }

  function itemDaPagina(k) {
    for (var i = 0; i < ITENS.length; i++) {
      var it = ITENS[i];
      if (it.onde !== P && it.onde !== A && it.onde !== E) continue;
      var c = chaveNaPagina(it);
      if (it.prefixo ? k.indexOf(c) === 0 : k === c) return it;
    }
    return null;
  }

  function itemDoArquivo(nome) {
    for (var i = 0; i < ITENS.length; i++) {
      var it = ITENS[i];
      if (it.padrao && it.padrao.test(nome)) return it;
      if (it.onde === A && nome === it.chave + '.json') return it;
      if ((it.onde === D || it.onde === F) && nome === it.chave) return it;
    }
    return null;
  }

  var _avisados = {};
  function verificar(silencioso) {
    var fora = [];
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (IGNORAR_LS.indexOf(k) !== -1) continue;
        if (!itemDaPagina(k)) fora.push({ onde: 'pagina', nome: k });
      }
    } catch (e) {}
    try {
      var dir = (typeof _BEKA_DIR !== 'undefined') ? _BEKA_DIR : null;
      var fs = window.bekaArquivos && window.bekaArquivos.fs;
      if (dir && fs) {
        (fs.readdirSync(dir) || []).forEach(function (n) {

          var nome = String(n);
          if (!itemDoArquivo(nome) && !itemDoArquivo(nome + '/')) fora.push({ onde: 'arquivo', nome: nome });
        });
      }
    } catch (e) {}
    if (!silencioso) {
      fora.forEach(function (f) {
        var id = f.onde + ':' + f.nome;
        if (_avisados[id]) return;
        _avisados[id] = true;
        console.warn('[Registro] dado fora do registro: ' + f.nome + ' (' + (f.onde === 'pagina' ? 'página' : 'pasta Beka') + '). Registre em src/js/registro-dados.js.');
      });
    }
    return fora;
  }

  var LIMITE_ITENS = 30, LIMITE_DIAS = 14, LIMITE_TEXTO = 6000;
  var CAMPOS_PROIBIDOS = /^(senha|password|token|access_token|refresh_token|api_?key|chave|secret|salario)$/i;

  function limpar(v, esconder, prof) {
    prof = prof || 0;
    if (v == null) return v;
    if (typeof v === 'string') {
      if (/^data:/.test(v)) return '[imagem guardada]';
      return v.length > 600 ? v.slice(0, 600) + '…' : v;
    }
    if (typeof v !== 'object') return v;
    if (prof > 6) return '[…]';
    if (Array.isArray(v)) return v.map(function (x) { return limpar(x, esconder, prof + 1); });
    var out = {};
    Object.keys(v).forEach(function (k) {
      if (CAMPOS_PROIBIDOS.test(k) || (esconder && esconder.indexOf(k) !== -1)) return;
      if (/^(foto|picture|avatar|imagem)$/i.test(k)) { out['tem_' + k] = !!v[k]; return; }
      out[k] = limpar(v[k], esconder, prof + 1);
    });
    return out;
  }

  function dataDe(x) { return x && typeof x === 'object' ? String(x.data || x.date || x.dia || '') : ''; }
  var RE_DATA = /^\d{4}-\d{2}-\d{2}/;

  function recortar(v, completo) {
    var n = completo ? LIMITE_ITENS * 3 : LIMITE_ITENS, d = completo ? LIMITE_DIAS * 4 : LIMITE_DIAS;
    if (Array.isArray(v)) {
      if (v.length <= n) return { valor: v };
      var ord = v.slice();
      if (ord.every(function (x) { return RE_DATA.test(dataDe(x)); })) ord.sort(function (a, b) { return dataDe(a) < dataDe(b) ? -1 : 1; });
      return { valor: ord.slice(-n), nota: 'mostrando os ' + n + ' mais recentes de ' + v.length };
    }
    if (v && typeof v === 'object') {
      var ks = Object.keys(v);
      if (ks.length > d && ks.every(function (k) { return RE_DATA.test(k); })) {
        ks.sort();
        var o = {}; ks.slice(-d).forEach(function (k) { o[k] = v[k]; });
        return { valor: o, nota: 'mostrando os ' + d + ' dias mais recentes de ' + ks.length };
      }
    }
    return { valor: v };
  }

  function lerPagina(k) {
    var raw = localStorage.getItem(k);
    if (raw === null) return undefined;
    try { return JSON.parse(raw); } catch (e) { return raw; }
  }

  function lerBruto(it) {
    if (it.ler) return it.ler(it);
    if (it.onde === E) return (typeof BekaState !== 'undefined' && BekaState.get) ? BekaState.get(it.chave) : lerPagina('bs_' + it.chave);
    if (it.onde === A) return (typeof _loadJson === 'function') ? _loadJson(it.chave, undefined) : lerPagina(it.chave);
    if (it.onde === P && it.prefixo) {
      var o = {};
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k.indexOf(it.chave) === 0) o[k.slice(it.chave.length)] = lerPagina(k);
      }
      return Object.keys(o).length ? o : undefined;
    }
    if (it.onde === P) return lerPagina(it.chave);
    return undefined;
  }

  function lerEmpresas() {
    var a = (typeof _wkCompanies === 'function') ? _wkCompanies() : lerPagina('ap_work_companies');
    if (!Array.isArray(a)) return undefined;
    var min = function (h) { var p = String(h || '').split(':'); return (+p[0] || 0) * 60 + (+p[1] || 0); };
    return a.map(function (c) {
      var per = Array.isArray(c.periodos) ? c.periodos : [];
      var trab = per.filter(function (p) { return p.tipo !== 'intervalo'; })
        .reduce(function (s, p) { return s + Math.max(0, min(p.fim) - min(p.ini)); }, 0);
      return {
        empresa: c.nome || '',
        horario: per.map(function (p) { return { inicio: p.ini, fim: p.fim, tipo: p.tipo === 'intervalo' ? 'intervalo' : 'trabalho' }; }),
        horas_de_trabalho_por_dia: Math.floor(trab / 60) + 'h' + (trab % 60 ? String(trab % 60).padStart(2, '0') : ''),
        dias_da_semana: Array.isArray(c.dias) && c.dias.length ? c.dias : 'não cadastrado no app (pergunte se não souber; o mais comum é segunda a sexta)'
      };
    });
  }

  function lerItem(it, completo) {
    if (it.sensivel || it.tipo !== 'dado') return { ok: false, motivo: it.sensivel ? 'sensível' : 'não é um dado legível' };
    var v;
    try { v = lerBruto(it); } catch (e) { return { ok: false, motivo: 'não consegui ler' }; }
    if (v === undefined || v === null || v === '') return { ok: true, vazio: true };
    var r = it.historico || Array.isArray(v) || (v && typeof v === 'object') ? recortar(v, completo) : { valor: v };
    var valor = limpar(r.valor, it.esconder);
    var txt = JSON.stringify(valor);
    var lim = completo ? LIMITE_TEXTO * 3 : LIMITE_TEXTO;
    if (txt && txt.length > lim) {
      return { ok: true, valor: txt.slice(0, lim) + '…', nota: 'cortado; peça esta seção sozinha para ver mais' + (r.nota ? ' (' + r.nota + ')' : '') };
    }
    return { ok: true, valor: valor, nota: r.nota };
  }

  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim(); }

  function lerArea(area, secao) {
    var a = norm(area);
    if (!AREAS[a] || a === 'interface' || a === 'sistema' || a === 'beka') return null;
    var itens = ITENS.filter(function (it) { return it.area === a && it.tipo === 'dado' && !it.sensivel; });
    if (secao) {
      var s = norm(secao);
      var achados = itens.filter(function (it) { return norm(it.chave) === s || norm(it.nome).indexOf(s) !== -1 || norm(it.chave).indexOf(s) !== -1; });
      if (!achados.length) return { area: AREAS[a], erro: 'Não achei a seção "' + secao + '".', secoes: itens.map(function (it) { return it.chave; }) };
      itens = achados;
    }
    var dados = {}, vazios = [];
    itens.forEach(function (it) {
      var r = lerItem(it, !!secao);
      if (!r.ok) return;
      if (r.vazio) { vazios.push(it.nome); return; }
      dados[it.chave] = { nome: it.nome, descricao: it.descricao, valor: r.valor };
      if (r.nota) dados[it.chave].nota = r.nota;
    });
    var out = { area: AREAS[a], dados: dados };
    if (vazios.length) out.sem_dados = vazios;
    if (DICAS[a]) out.dica = DICAS[a];
    return out;
  }

  function lista(area) {
    var a = area ? norm(area) : '';
    return ITENS.filter(function (it) { return !a || it.area === a; }).map(function (it) {
      return { nome: it.nome, chave: it.chave, area: it.area, tipo: it.tipo, onde: it.onde, descricao: it.descricao, sensivel: !!it.sensivel };
    });
  }

  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('load', function () { setTimeout(function () { try { verificar(); } catch (e) {} }, 8000); });
  }

  return {
    AREAS: AREAS, itens: function () { return ITENS.slice(); },
    lista: lista, lerArea: lerArea, verificar: verificar,
    itemDaPagina: itemDaPagina, itemDoArquivo: itemDoArquivo
  };
})();
