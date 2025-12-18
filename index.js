const express = require('express')
const cors = require('cors')
const app = express()
app.use(cors())
app.use(express.json())
const mysql = require('mysql')
const port = 3000


const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'db_hair_planner'
})

app.listen(port, () => {
  connection.connect(err => {
    if (err) {
      console.error('Erro ao conectar à base de dados: ' + err.stack)
      return
    } else {
      console.log("rodou!");
    }
  })
  console.log('Servidor abrido na porta 3000')
})


app.get('/', (req, res) => { res.redirect('/usuarios') })




/** Devolve a lista de todos os produtos */
app.get('/usuarios', (req, res) => {

  const consultaSql ='SELECT * FROM tbusuario';

  connection.query( consultaSql, (error, rows) => {

    if (!error){
      res.json(rows); // se não tiver erro na consulta, exibe os usuários
    } else {
      console.log('Erro ao consultar os dados: ' + error.stack);
      res.json([]);
    }
    
  })

  
})




/** Devolve um produto específico pelo seu id */
app.get('/usuario/:id', (req, res) => {
    const id = +req.params.id
    const consultaSql ='SELECT * FROM tbusuario WHERE id = '+id;
    
    if ( id >= 0 ) {
        connection.query(consultaSql, (error, rows) => {
          if (!error){
            res.json(rows[0])
          }else {
            console.log('Erro ao consultar os dados: ' + error.stack);
            res.json({});
          } 
        })

    } else {
      console.log('Erro na consulta: id inválido');
      res.json({});
    }
})





/** Cria um novo usuário */
app.post('/usuario', (req, res) => {
  const data = req.body;

  console.log(data);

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


/*

//Obter o preço de um produto dado o seu id
app.get('/usuario/:id/preco', (req, res) => {
  const id = +req.params.id
    if (req.params.id && id >= 0) {
        const prod = produtos.find(p => p.id === id)
        if (prod) { 
          res.json(prod.preco) 
        } else { 
          res.json({}) 
        }
    } else {
      res.json({})
    }
})*/




// app.listen(port, () => {
//   console.log(`Example app listening on port ${port}`)
// })