// KELO Remote: portable Windows agent, visible, local consent, no elevation.
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;

internal static class Agent {
    const string Origin = "https://kelffren.github.io";
    const int Port = 9477;
    [DllImport("user32.dll")] static extern bool SetCursorPos(int x,int y);
    [DllImport("user32.dll")] static extern void mouse_event(uint flags,uint x,uint y,uint data,UIntPtr extra);
    [DllImport("user32.dll")] static extern void keybd_event(byte vk,byte scan,uint flags,UIntPtr extra);
    [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern short VkKeyScan(char ch);
    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
    static volatile bool running, allowed;
    static string pin;
    static DateTime expires;
    static int failures;
    static int cloudSince;
    static string shown;
    static TcpListener listener;
    static Label state;
    static bool leftDown, rightDown, middleDown;
    static readonly JavaScriptSerializer Json = new JavaScriptSerializer { MaxJsonLength = 65536 };
    const string Relay = "https://kelo-software-inbox.onrender.com/remote-api/agent/pull";
    static string NewPin() {
        using(var rng = RandomNumberGenerator.Create()) {
            var bytes = new byte[4];
            rng.GetBytes(bytes);
            return (BitConverter.ToUInt32(bytes,0) % 1000000).ToString("D6");
        }
    }
    [STAThread] static void Main() {
        try { SetProcessDPIAware(); } catch {}
        try { ServicePointManager.SecurityProtocol = (SecurityProtocolType)3072; } catch {}
        Application.EnableVisualStyles();
        using(var mutex = new Mutex(false, @"Local\KeloRemoteEngine")) {
            if(!mutex.WaitOne(0)) { MessageBox.Show("KELO Remote ya está abierto."); return; }
            try {
                listener = new TcpListener(IPAddress.Loopback,Port);
                listener.Start();
            } catch { MessageBox.Show("No se pudo abrir el agente. Cierra otra instancia de KELO Remote."); return; }
            pin=NewPin(); running=true;
            using(var form = new Form { Text="KELO Remote", ClientSize=new Size(410,240), StartPosition=FormStartPosition.CenterScreen, TopMost=true, FormBorderStyle=FormBorderStyle.FixedDialog, MaximizeBox=false }) {
                var label=new Label { Text="PIN: "+pin, Font=new Font("Consolas",25), Left=20,Top=15,Width=370,Height=50 };
                state=new Label { Text="Escribe el PIN en la página KELO de esta PC.\nEl control está desactivado hasta que lo autorices.",Left=20,Top=75,Width=370,Height=55 };
                var start=new Button { Text="Autorizar control (30 min)",Left=20,Top=140,Width=210,Height=35 };
                var stop=new Button { Text="Detener y cerrar",Left=240,Top=140,Width=150,Height=35 };
                start.Click += delegate { if(allowed)return; failures=0; expires=DateTime.UtcNow.AddMinutes(30); allowed=true; start.Enabled=false; SetState("Control autorizado. Escribe el PIN en la página de esta PC."); };
                stop.Click += delegate { form.Close(); };
                form.FormClosing += delegate { allowed=false; running=false; listener.Stop(); };
                form.Controls.AddRange(new Control[]{label,state,start,stop});
                var worker=new Thread(Serve){ IsBackground=true };
                var cloud=new Thread(PollCloud){ IsBackground=true };
                worker.Start();
                cloud.Start();
                Application.Run(form);
                worker.Join(3000);
                ReleaseButtons();
            }
            mutex.ReleaseMutex();
        }
    }
    static void ReleaseButtons() {
        if(leftDown) mouse_event(4,0,0,0,UIntPtr.Zero);
        if(rightDown) mouse_event(16,0,0,0,UIntPtr.Zero);
        if(middleDown) mouse_event(64,0,0,0,UIntPtr.Zero);
        leftDown=rightDown=middleDown=false;
    }
    static void Serve() {
        while(running) {
            try { using(var client=listener.AcceptTcpClient()) { client.ReceiveTimeout=1500; client.SendTimeout=1500; Handle(client.GetStream()); } }
            catch(SocketException) { if(!running)break; }
            catch(IOException) {}
            catch(Exception) {}
        }
    }
    static string ReadHeader(Stream s) {
        var data=new List<byte>();
        while(data.Count<8192) {
            int next=s.ReadByte(); if(next<0)return null;
            data.Add((byte)next); int n=data.Count;
            if(n>=4 && data[n-4]==13 && data[n-3]==10 && data[n-2]==13 && data[n-1]==10) return Encoding.ASCII.GetString(data.ToArray());
        }
        return null;
    }
    static void Respond(Stream s,int code,bool cors=false) {
        string body=code==204?"":code==200?"{\"ok\":true}":"{\"ok\":false}";
        string reason=code==200?"OK":code==204?"No Content":code==401?"Unauthorized":code==403?"Forbidden":code==404?"Not Found":"Bad Request";
        string headers=cors?"Access-Control-Allow-Origin: "+Origin+"\r\nAccess-Control-Allow-Private-Network: true\r\nAccess-Control-Allow-Methods: GET, POST, OPTIONS\r\nAccess-Control-Allow-Headers: content-type\r\nVary: Origin\r\n":"";
        byte[] bytes=Encoding.ASCII.GetBytes("HTTP/1.1 "+code+" "+reason+"\r\n"+headers+"Content-Type: application/json\r\nContent-Length: "+body.Length+"\r\nConnection: close\r\n\r\n"+body);
        s.Write(bytes,0,bytes.Length);
    }
    static void Handle(Stream s) {
        string raw=ReadHeader(s); if(raw==null)return;
        string[] lines=raw.Split(new[]{"\r\n"},StringSplitOptions.None);
        string[] req=lines[0].Split(' '); if(req.Length!=3){Respond(s,400);return;}
        var headers=new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase);
        for(int i=1;i<lines.Length;i++){int colon=lines[i].IndexOf(':');if(colon>0)headers[lines[i].Substring(0,colon)]=lines[i].Substring(colon+1).Trim();}
        string origin,host,cl,ct;
        if(!headers.TryGetValue("Host",out host)||host!="127.0.0.1:9477"){Respond(s,403);return;}
        if(!headers.TryGetValue("Origin",out origin)||origin!=Origin){Respond(s,403);return;}
        if(req[0]=="OPTIONS"){Respond(s,204,true);return;}
        if(req[0]=="GET"&&req[1]=="/health"){Respond(s,allowed&&DateTime.UtcNow<expires?200:403,true);return;}
        if(req[0]!="POST"||req[1]!="/input"){Respond(s,404,true);return;}
        int length;
        if(headers.ContainsKey("Transfer-Encoding")||!headers.TryGetValue("Content-Type",out ct)||!ct.StartsWith("application/json",StringComparison.OrdinalIgnoreCase)||!headers.TryGetValue("Content-Length",out cl)||!int.TryParse(cl,out length)||length<1||length>8192){Respond(s,400,true);return;}
        var body=new byte[length];int got=0;
        while(got<length){int n=s.Read(body,got,length-got);if(n==0)return;got+=n;}
        if(!allowed||DateTime.UtcNow>=expires){allowed=false;ReleaseButtons();Respond(s,403,true);return;}
        var cmd=Json.Deserialize<Dictionary<string,object>>(Encoding.UTF8.GetString(body));
        if(cmd==null||Get(cmd,"pin")!=pin){if(++failures>=5){allowed=false;ReleaseButtons();}Respond(s,401,true);return;}
        failures=0;
        Respond(s,Apply(cmd)?200:400,true);
    }
    static string Get(Dictionary<string,object> cmd,string key){object value;return cmd.TryGetValue(key,out value)?Convert.ToString(value,CultureInfo.InvariantCulture):"";}
    static bool Apply(Dictionary<string,object> cmd) {
        if(!allowed||!running||DateTime.UtcNow>=expires)return false;
        string type=Get(cmd,"t"),button=Get(cmd,"button");
        if(type=="move"||type=="tap"||type=="button"){
            double x,y;
            if(!double.TryParse(Get(cmd,"x"),NumberStyles.Float,CultureInfo.InvariantCulture,out x)||!double.TryParse(Get(cmd,"y"),NumberStyles.Float,CultureInfo.InvariantCulture,out y)||double.IsNaN(x)||double.IsNaN(y)||x<0||x>1||y<0||y>1)return false;
            var screen=Screen.PrimaryScreen.Bounds;
            SetCursorPos(screen.X+(int)(x*(screen.Width-1)),screen.Y+(int)(y*(screen.Height-1)));
            if(type=="tap"){
                uint downFlag,upFlag;
                string which=button=="right"?"right":button=="middle"?"middle":"left";
                if(!Track(which,true,out downFlag)||!Track(which,false,out upFlag))return false;
                mouse_event(downFlag,0,0,0,UIntPtr.Zero);mouse_event(upFlag,0,0,0,UIntPtr.Zero);
            }
            if(type=="button"){
                bool down; if(!bool.TryParse(Get(cmd,"down"),out down))return false;
                uint flags;
                if(!Track(button,down,out flags))return false;
                mouse_event(flags,0,0,0,UIntPtr.Zero);
            }
            return true;
        }
        if(type=="wheel"){
            double dy;if(!double.TryParse(Get(cmd,"dy"),NumberStyles.Float,CultureInfo.InvariantCulture,out dy)||double.IsNaN(dy))return false;
            mouse_event(0x800,0,0,unchecked((uint)(int)(Math.Max(-240,Math.Min(240,dy))*4)),UIntPtr.Zero);return true;
        }
        if(type=="key"){
            bool down; if(!bool.TryParse(Get(cmd,"down"),out down))return false;
            byte vk; bool shift;
            if(!TryVk(Get(cmd,"code"),out vk,out shift))return false;
            if(shift&&down) keybd_event(0x10,0,0,UIntPtr.Zero);
            keybd_event(vk,0,down?0u:2u,UIntPtr.Zero);
            if(shift&&!down) keybd_event(0x10,0,2u,UIntPtr.Zero);
            return true;
        }
        return false;
    }
    static bool Track(string button,bool down,out uint flags){
        if(button=="left"||button==""){flags=down?2u:4u;leftDown=down;return true;}
        if(button=="right"){flags=down?8u:16u;rightDown=down;return true;}
        if(button=="middle"){flags=down?32u:64u;middleDown=down;return true;}
        flags=0;return false;
    }
    static bool TryVk(string code,out byte vk,out bool shift){
        vk=0;shift=false;
        if(code=="Backspace"){vk=0x08;return true;}
        if(code=="Enter"){vk=0x0D;return true;}
        if(code=="Tab"){vk=0x09;return true;}
        if(code=="Escape"){vk=0x1B;return true;}
        if(code==" "||code=="Space"){vk=0x20;return true;}
        if(code=="ArrowLeft"){vk=0x25;return true;}
        if(code=="ArrowUp"){vk=0x26;return true;}
        if(code=="ArrowRight"){vk=0x27;return true;}
        if(code=="ArrowDown"){vk=0x28;return true;}
        if(code!=null&&code.Length==1){
            short scan=VkKeyScan(code[0]);
            if(scan==-1)return false;
            vk=(byte)(scan&0xFF);
            shift=((scan>>8)&1)==1;
            return true;
        }
        return false;
    }
    static void SetState(string text){
        if(text==shown)return;
        shown=text;
        var label=state;
        if(label==null||label.IsDisposed)return;
        try{
            if(label.InvokeRequired) label.BeginInvoke((Action)delegate{ if(!label.IsDisposed) label.Text=text; });
            else label.Text=text;
        }catch{}
    }
    static void PollCloud(){
        while(running){
            if(!allowed||DateTime.UtcNow>=expires){Thread.Sleep(400);continue;}
            try{
                var req=(HttpWebRequest)WebRequest.Create(Relay);
                req.Method="POST";
                req.ContentType="application/json";
                req.Timeout=8000;
                req.ReadWriteTimeout=8000;
                byte[] body=Encoding.UTF8.GetBytes("{\"pin\":\""+pin+"\",\"since\":"+cloudSince.ToString(CultureInfo.InvariantCulture)+",\"wait\":1500}");
                using(var stream=req.GetRequestStream()) stream.Write(body,0,body.Length);
                using(var res=(HttpWebResponse)req.GetResponse())
                using(var reader=new StreamReader(res.GetResponseStream())) HandleCloud(reader.ReadToEnd());
            }catch{Thread.Sleep(800);}
        }
    }
    static void HandleCloud(string json){
        var root=Json.Deserialize<Dictionary<string,object>>(json);
        if(root==null)return;
        object linked; bool on=root.TryGetValue("linked",out linked)&&Convert.ToBoolean(linked);
        SetState(on?"Enlazado. El teléfono controla esta PC.":"Autorizado. Escribe este PIN en la página de esta PC.");
        if(!on)return;
        object raw; if(!root.TryGetValue("messages",out raw))return;
        var list=raw as System.Collections.ArrayList;
        if(list==null)return;
        foreach(var item in list){
            var msg=item as Dictionary<string,object>;
            if(msg==null)continue;
            object seq; if(msg.TryGetValue("seq",out seq)) cloudSince=Math.Max(cloudSince,Convert.ToInt32(seq));
            object payload; if(!msg.TryGetValue("payload",out payload))continue;
            var cmd=payload as Dictionary<string,object>;
            if(cmd!=null&&allowed) Apply(cmd);
        }
    }
}
