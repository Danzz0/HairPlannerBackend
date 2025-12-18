const express = require('express');
const cors = require('cors');
const app = express();
app.use(cors());
app.use(express.json());
const mysql = require('mysql');
const port = 3000;

const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'db_hair_planner'
});





app.listen(port, () => {
  connection.connect(err => {
    if (err) {
      console.error('Erro ao conectar à base de dados: ' + err.stack);
      return;
    } else {
      console.log("Servidor rodando na porta 3000");
      // Criar tabelas necessárias
      criarTabelaTarefas();
      criarTabelaSequencias();
      criarTabelaQuestionarios();
    }
  });
});

function criarTabelaTarefas() {
  const sql = `
    CREATE TABLE IF NOT EXISTS tbtarefa (
      id INT AUTO_INCREMENT PRIMARY KEY,
      data DATE NOT NULL,
      tipo ENUM('HIDRATACAO', 'NUTRICAO', 'RECONSTRUCAO') NOT NULL,
      descricao VARCHAR(255) NOT NULL,
      status ENUM('PENDENTE', 'CONCLUIDA', 'CANCELADA') DEFAULT 'PENDENTE',
      pontos INT DEFAULT 10,
      observacoes TEXT,
      idUsuario INT NOT NULL,
      FOREIGN KEY (idUsuario) REFERENCES tbusuario(id) ON DELETE CASCADE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_usuario_data (idUsuario, data)
    )
  `;
  
  connection.query(sql, (error) => {
    if (error) {
      console.error('Erro ao criar tabela de tarefas:', error);
    } else {
      console.log('Tabela de tarefas verificada/criada com sucesso');
    }
  });
}

function criarTabelaSequencias() {
  const sql = `
    CREATE TABLE IF NOT EXISTS tbsequencia (
      id INT AUTO_INCREMENT PRIMARY KEY,
      idUsuario INT NOT NULL,
      data DATE NOT NULL,
      FOREIGN KEY (idUsuario) REFERENCES tbusuario(id) ON DELETE CASCADE,
      UNIQUE KEY unique_usuario_data (idUsuario, data)
    )
  `;
  
  connection.query(sql, (error) => {
    if (error) {
      console.error('Erro ao criar tabela de sequências:', error);
    } else {
      console.log('Tabela de sequências verificada/criada com sucesso');
    }
  });
}

function criarTabelaQuestionarios() {
  const sql = `
    CREATE TABLE IF NOT EXISTS tbquestionario (
      id INT AUTO_INCREMENT PRIMARY KEY,
      idUsuario INT NOT NULL,
      curvatura VARCHAR(10),
      ressecamento INT,
      lavagens INT,
      cuidado INT,
      FOREIGN KEY (idUsuario) REFERENCES tbusuario(id) ON DELETE CASCADE
    )
  `;
  
  connection.query(sql, (error) => {
    if (error) {
      console.error('Erro ao criar tabela de questionários:', error);
    } else {
      console.log('Tabela de questionários verificada/criada com sucesso');
    }
  });
}

// Rotas de usuários
app.get('/', (req, res) => { res.redirect('/usuarios'); });

app.get('/usuarios', (req, res) => {
  const consultaSql = 'SELECT * FROM tbusuario';
  connection.query(consultaSql, (error, rows) => {
    if (!error) {
      res.json(rows);
    } else {
      console.log('Erro ao consultar os dados: ' + error.stack);
      res.json([]);
    }
  });
});


app.put('/usuario/questionario', (req, res) => {
  const data = req.body;

  if (!data || Object.keys(data).length == 0) {
    return res.status(400).json({ error: 'requisição veio vazia' });
  }
/*

UPDATE tbusuario SET = ? ORDER BY id DESC LIMIT 1;

*/

  const consultaSql = "UPDATE tbusuario SET ? WHERE id = (SELECT MAX(id) FROM tbusuario)";

  connection.query(consultaSql, data, (error, result) => {

    if (error) {
      console.error('Erro ao atualizar dados: ' + error.stack);
      return res.status(500).json({ error: 'Erro ao atualizar dados' });
    }

    res.status(201).json({ id: result.insertId, ...data });
  });
});




app.get('/usuario/:id', (req, res) => {
  const id = +req.params.id;
  const consultaSql = 'SELECT * FROM tbusuario WHERE id = ' + id;
  
  if (id >= 0) {
    connection.query(consultaSql, (error, rows) => {
      if (!error) {
        res.json(rows[0]);
      } else {
        console.log('Erro ao consultar os dados: ' + error.stack);
        res.json({});
      }
    });
  } else {
    console.log('Erro na consulta: id inválido');
    res.json({});
  }
});

app.post('/usuario', (req, res) => {
  const data = req.body;

  if (!data || Object.keys(data).length == 0) {
    return res.status(400).json({ error: 'requisição veio vazia' });
  }

  const consultaSql = "INSERT INTO tbusuario SET ?";
  connection.query(consultaSql, data, (error, result) => {
    if (error) {
      console.error('Erro ao inserir dados: ' + error.stack);
      return res.status(500).json({ error: 'Erro ao inserir dados' });
    }
    res.status(201).json({ id: result.insertId, ...data });
  });
});

// Atualizar usuário com pontos
app.post('/usuarios/:id/pontos', (req, res) => {
  const id = +req.params.id;
  const { pontos } = req.body;

  const consultaSql = "UPDATE tbusuario SET pontos = pontos + ? WHERE id = ?";
  connection.query(consultaSql, [pontos, id], (error, result) => {
    if (error) {
      console.error('Erro ao atualizar pontos: ' + error.stack);
      return res.status(500).json({ error: 'Erro ao atualizar pontos' });
    }
    
    // Recuperar usuário atualizado
    connection.query('SELECT * FROM tbusuario WHERE id = ?', [id], (err, rows) => {
      if (!err && rows.length > 0) {
        res.json(rows[0]);
      } else {
        res.status(404).json({ error: 'Usuário não encontrado' });
      }
    });
  });
});

// Registrar sequência diária
app.post('/usuarios/:id/sequencia', (req, res) => {
  const id = +req.params.id;
  const hoje = new Date().toISOString().split('T')[0];

  // Verificar se já registrou hoje
  const verificaSql = "SELECT * FROM tbsequencia WHERE idUsuario = ? AND data = ?";
  connection.query(verificaSql, [id, hoje], (error, results) => {
    if (error) {
      console.error('Erro ao verificar sequência: ' + error.stack);
      return res.status(500).json({ error: 'Erro ao verificar sequência' });
    }

    if (results.length === 0) {
      // Registrar sequência de hoje
      const insereSql = "INSERT INTO tbsequencia (idUsuario, data) VALUES (?, ?)";
      connection.query(insereSql, [id, hoje], (err) => {
        if (err) {
          console.error('Erro ao registrar sequência: ' + err.stack);
          return res.status(500).json({ error: 'Erro ao registrar sequência' });
        }

        // Calcular sequência atual
        const sequenciaSql = `
          SELECT COUNT(*) as dias FROM tbsequencia 
          WHERE idUsuario = ? 
          AND data >= DATE_SUB(?, INTERVAL 7 DAY)
        `;
        connection.query(sequenciaSql, [id, hoje], (err2, result2) => {
          if (!err2) {
            res.json({ sequencia: result2[0].dias });
          } else {
            res.json({ sequencia: 1 });
          }
        });
      });
    } else {
      res.json({ sequencia: 0 }); // Já registrou hoje
    }
  });
});

// Obter ranking global
app.get('/ranking', (req, res) => {
  const consultaSql = `
    SELECT 
      u.id,
      u.nome,
      u.pontos,
      FLOOR(u.pontos / 100) + 1 as nivel,
      (SELECT COUNT(*) FROM tbsequencia s WHERE s.idUsuario = u.id AND s.data >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)) as sequenciaAtual
    FROM tbusuario u
    ORDER BY u.pontos DESC
    LIMIT 10
  `;

  connection.query(consultaSql, (error, rows) => {
    if (!error) {
      const ranking = rows.map((row, index) => ({
        posicao: index + 1,
        nome: row.nome,
        pontos: row.pontos,
        nivel: row.nivel,
        sequenciaAtual: row.sequenciaAtual
      }));
      res.json(ranking);
    } else {
      console.error('Erro ao obter ranking:', error);
      res.status(500).json({ error: 'Erro ao obter ranking' });
    }
  });
});

// Obter estatísticas do usuário
app.get('/estatisticas/:idUsuario', (req, res) => {
  const idUsuario = +req.params.idUsuario;

  const estatisticasSql = `
    SELECT 
      (SELECT COUNT(*) FROM tbtarefa WHERE idUsuario = ?) as totalTarefas,
      (SELECT COUNT(*) FROM tbtarefa WHERE idUsuario = ? AND status = 'CONCLUIDA') as tarefasConcluidas,
      (SELECT COUNT(*) FROM tbsequencia WHERE idUsuario = ? AND data >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)) as diasConsecutivos,
      (SELECT MAX(sequencia) FROM (
        SELECT COUNT(*) as sequencia FROM tbsequencia 
        WHERE idUsuario = ? 
        GROUP BY DATE_FORMAT(data, '%Y-%m')
      ) as sub) as melhorSequencia,
      (SELECT SUM(pontos) FROM tbtarefa WHERE idUsuario = ? AND status = 'CONCLUIDA' AND WEEK(data) = WEEK(CURDATE())) as pontosSemana
  `;

  connection.query(estatisticasSql, [idUsuario, idUsuario, idUsuario, idUsuario, idUsuario], (error, results) => {
    if (!error && results.length > 0) {
      const estatisticas = results[0];
      const taxaConclusao = estatisticas.totalTarefas > 0 
        ? Math.round((estatisticas.tarefasConcluidas / estatisticas.totalTarefas) * 100) 
        : 0;

      // Obter nível do usuário
      connection.query('SELECT pontos FROM tbusuario WHERE id = ?', [idUsuario], (err, userRows) => {
        if (!err && userRows.length > 0) {
          const nivel = Math.floor(userRows[0].pontos / 100) + 1;

          // Obter posição no ranking
          connection.query(`
            SELECT COUNT(*) + 1 as posicao FROM tbusuario 
            WHERE pontos > (SELECT pontos FROM tbusuario WHERE id = ?)
          `, [idUsuario], (err2, rankRows) => {
            const ranking = rankRows[0]?.posicao || 1;

            res.json({
              totalTarefas: estatisticas.totalTarefas,
              tarefasConcluidas: estatisticas.tarefasConcluidas,
              taxaConclusao: taxaConclusao,
              diasConsecutivos: estatisticas.diasConsecutivos,
              melhorSequencia: estatisticas.melhorSequencia || 0,
              pontosSemana: estatisticas.pontosSemana || 0,
              nivel: nivel,
              ranking: ranking
            });
          });
        }
      });
    } else {
      res.status(500).json({ error: 'Erro ao obter estatísticas' });
    }
  });
});

// Rotas de Tarefas
app.get('/tarefas', (req, res) => {
  const consultaSql = 'SELECT * FROM tbtarefa ORDER BY data DESC';
  connection.query(consultaSql, (error, rows) => {
    if (!error) {
      res.json(rows);
    } else {
      console.log('Erro ao consultar tarefas: ' + error.stack);
      res.status(500).json({ error: 'Erro ao consultar tarefas' });
    }
  });
});

app.get('/tarefas/usuario/:idUsuario', (req, res) => {
  const idUsuario = +req.params.idUsuario;
  const consultaSql = 'SELECT * FROM tbtarefa WHERE idUsuario = ? ORDER BY data DESC';
  
  connection.query(consultaSql, [idUsuario], (error, rows) => {
    if (!error) {
      res.json(rows);
    } else {
      console.log('Erro ao consultar tarefas do usuário: ' + error.stack);
      res.status(500).json({ error: 'Erro ao consultar tarefas' });
    }
  });
});

app.get('/tarefas/usuario/:idUsuario/periodo', (req, res) => {
  const idUsuario = +req.params.idUsuario;
  const { inicio, fim } = req.query;
  
  const consultaSql = 'SELECT * FROM tbtarefa WHERE idUsuario = ? AND data BETWEEN ? AND ? ORDER BY data';
  
  connection.query(consultaSql, [idUsuario, inicio, fim], (error, rows) => {
    if (!error) {
      res.json(rows);
    } else {
      console.log('Erro ao consultar tarefas por período: ' + error.stack);
      res.status(500).json({ error: 'Erro ao consultar tarefas' });
    }
  });
});

app.get('/tarefas/pontuacao/:idUsuario', (req, res) => {
  const idUsuario = +req.params.idUsuario;
  const consultaSql = 'SELECT SUM(pontos) as totalPontos FROM tbtarefa WHERE idUsuario = ? AND status = "CONCLUIDA"';
  
  connection.query(consultaSql, [idUsuario], (error, result) => {
    if (!error) {
      const totalPontos = result[0].totalPontos || 0;
      res.json(totalPontos);
    } else {
      console.log('Erro ao consultar pontuação: ' + error.stack);
      res.status(500).json({ error: 'Erro ao consultar pontuação' });
    }
  });
});

app.post('/tarefas', (req, res) => {
  const data = req.body;

  if (!data || Object.keys(data).length == 0) {
    return res.status(400).json({ error: 'requisição veio vazia' });
  }

  const consultaSql = "INSERT INTO tbtarefa SET ?";
  connection.query(consultaSql, data, (error, result) => {
    if (error) {
      console.error('Erro ao inserir tarefa: ' + error.stack);
      return res.status(500).json({ error: 'Erro ao inserir tarefa' });
    }
    res.status(201).json({ id: result.insertId, ...data });
  });
});

app.put('/tarefas/:id', (req, res) => {
  const id = +req.params.id;
  const data = req.body;

  const consultaSql = "UPDATE tbtarefa SET ? WHERE id = ?";
  connection.query(consultaSql, [data, id], (error, result) => {
    if (error) {
      console.error('Erro ao atualizar tarefa: ' + error.stack);
      return res.status(500).json({ error: 'Erro ao atualizar tarefa' });
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Tarefa não encontrada' });
    }
    res.json({ id, ...data });
  });
});

app.patch('/tarefas/:id/concluir', (req, res) => {
  const id = +req.params.id;

  const consultaSql = "UPDATE tbtarefa SET status = 'CONCLUIDA' WHERE id = ?";
  connection.query(consultaSql, [id], (error, result) => {
    if (error) {
      console.error('Erro ao concluir tarefa: ' + error.stack);
      return res.status(500).json({ error: 'Erro ao concluir tarefa' });
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Tarefa não encontrada' });
    }
    res.json({ message: 'Tarefa concluída com sucesso' });
  });
});

app.delete('/tarefas/:id', (req, res) => {
  const id = +req.params.id;

  const consultaSql = "DELETE FROM tbtarefa WHERE id = ?";
  connection.query(consultaSql, [id], (error, result) => {
    if (error) {
      console.error('Erro ao excluir tarefa: ' + error.stack);
      return res.status(500).json({ error: 'Erro ao excluir tarefa' });
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Tarefa não encontrada' });
    }
    res.json({ message: 'Tarefa excluída com sucesso' });
  });
});

// Rotas para questionários
app.post('/questionario', (req, res) => {
  const data = req.body;

  const consultaSql = "INSERT INTO tbquestionario SET ?";
  connection.query(consultaSql, data, (error, result) => {
    if (error) {
      console.error('Erro ao inserir questionário: ' + error.stack);
      return res.status(500).json({ error: 'Erro ao inserir questionário' });
    }
    res.status(201).json({ id: result.insertId, ...data });
  });
});

app.get('/questionario/usuario/:idUsuario', (req, res) => {
  const idUsuario = +req.params.idUsuario;
  const consultaSql = 'SELECT * FROM tbquestionario WHERE idUsuario = ?';
  
  connection.query(consultaSql, [idUsuario], (error, rows) => {
    if (!error) {
      res.json(rows[0] || null);
    } else {
      console.log('Erro ao consultar questionário: ' + error.stack);
      res.status(500).json({ error: 'Erro ao consultar questionário' });
    }
  });
});