include "defaultlocomotivecabin.gs"
include "locomotive.gs"
include "trainz.gs"
include "gs.gs"
include "common.gs"
include "world.gs"
include "vehicle.gs"
include "train.gs"

include "CyriScriptSecondary.gs"

class MyCabinData isclass CabinData
{
    public bool m_simpleMode = true;

    public float kb;                 // Показания крана машиниста (тормозное давление)
    public float trainbrake_lever;   // Положение ручки тормоза поезда

    public bool doorleft_open;       // Левая дверь открыта
    public bool doorright_open;      // Правая дверь открыта
    public bool doors_locked = true; // Состояние "двери заблокированы"

    public bool left_right;          // Направление: true — вправо, false — влево
    public bool svet_kabina;         // Освещение кабины
    public bool svet_salon;          // Освещение салона
	public bool svet_salon_sent;     // Отправленное значение (кеш)
    public bool rabota;              // Режим "Работа"
    public bool BPSN;                // БПСН (блок питания сети)
    public bool motor_compr;         // Мотор-компрессор
    public bool ars_sig;             // Сигнал АРС
    public bool als_sig;             // Сигнал АЛС
    public bool kvc_automat;         // Автомат КВЦ
    public bool avar_svet_a49;       // Аварийное освещение А49
    public bool AKB;                 // Аккумуляторная батарея (включена/отключена)
    public bool rc_1 = true;         // Реле цепей РЦ-1
    public bool avar_svet;           // Аварийное освещение
    public bool fary;                // Фары
	public bool fary_sent;           // Отправленное значение (кеш)
    public bool vus;                 // ВУС (выключатель управления светом)
    public bool krishka_1;           // Крышка 1 (например, крышка аппаратного шкафа)
    public bool krishka_2;           // Крышка 2

    public Soup other;               // Дополнительные данные
};

class Cab isclass DefaultLocomotiveCabin 
{
	define int ALS_0  = 0;
	define int ALS_OC = 1;
	define int ALS_AO = 2;
	define int ALS_40 = 4;
	define int ALS_60 = 6;
	define int ALS_70 = 7;
	define int ALS_80 = 8;

	//kontroller
	define float KB_X3  = 3.6;
	define float KB_X2  = 2.4;
	define float KB_X1  = 1.2;
	define float KB_0   = 0.0;
	define float KB_T1  = -1.2;
	define float KB_T1a = -2.4;
	define float KB_T2  = -3.6;

	thread void Als_Thread();
	thread void ArsStartThread();
	Asset myasset;
	Asset textures;
	float m_throttleEngineValue;		

	float ov = 0.0;
	float dt;
	int kv_pos = 0;
	int kv_pos_old = 0;

	int cpos = 0;
	int cposc = 0;
	
	Train m_train;
	CyriScriptSecondary m_cyriLoco;

	bool cm = false;

	bool m_ALSG = false;

	bool m_simpleModeThread;

	bool m_lsd, m_rk, m_rp, m_lsn, m_ln, m_lkvc, m_lkvd, m_lvd, m_lkt, m_lst;
	// Индикаторы различных ламп/сигналов:
	// m_lsd  — лампа "Двери закрыты"
	// m_rk   — реле контроля
	// m_rp   — реле питания
	// m_lsn  — лампа "СН"
	// m_ln   — лампа "Н"
	// m_lkvc — лампа КВЦ
	// m_lkvd — лампа КВД
	// m_lvd  — лампа ВД
	// m_lkt  — лампа КТ
	// m_lst  — лампа СТ

	// Сигналы АРС по частотам:
	// m_arsOch — отключение АРС
	// m_ars0   — код 0
	// m_ars4   — код 4
	// m_ars6   — код 6
	// m_ars7   — код 7
	// m_ars8   — код 8
	// m_rs     — разрешающий сигнал
	bool m_arsOch, m_ars0, m_ars4, m_ars6, m_ars7, m_ars8, m_rs;
	// Флаги изменения частот, чтобы не задавать каждый раз одинаковые текстуры
	bool m_arsOchChanged, m_ars0Changed, m_ars4Changed, m_ars6Changed, m_ars7Changed, m_ars8Changed, m_rsChanged;
	// Флаги изменения текущего либо главного локомотива 
	bool m_alsThread_LocoChanged, m_isFrontmost;

	bool m_SpeedThread;

	bool m_arsStart;      // АРС: начало движения
	bool m_arsStopping;   // АРС: режим торможения

	bool m_passedRed;     // Проезд красного сигнала

	int  m_speedLimit;    // Ограничение скорости

	bool m_HorLiftDoorsOpened; // Горизонтальные лифтовые двери открыты	

	bool kb_works = false; // Кран машиниста работает (есть управление тормозами)

	bool m_doorLapsInit;  // Инициализация фиксации дверных замков

	bool ars_disables_sch = false; // АРС отключает силовую цепь (размыкает контактор)


	MyCabinData cd = null;
	CabinControl throttle_lever2;
	Signal m_nextSignal;
	
	void SetHeadlightData();
	void PostMessageToVehicles(string minor);
	void BatteryChanged(bool restore);
	void SetPowerOn();
	void SetPowerOff();
	void SetSimpleMode(bool value);
	void UpdateLightsState();
	void SetLampsOnThrottleDown();
	void SetLampsOnThrottleUp();
	void SetLampsByThrottlePos(int pos);
	void SetBrakeLight(int throttlePos);
	void OpenDoors(bool right);
	void CloseDoors();
	thread void SimpleModeThread();
	
	void Print(string s) 
	{
		Interface.Print(loco.GetName()+":"+s);
	}
	
	void SetFirstLoco() 
	{
		if (loco != m_train.GetFrontmostLocomotive())
			m_train.Turnaround();				
	}

	bool IsLastVehicle()
	{
		Vehicle[] vehicles = m_train.GetVehicles();
		return (loco == vehicles[vehicles.size()-1]);
	}

	void PlaySound(string sound)
	{
		World.PlaySound(myasset, "sound/" + sound, 1.0f, 3, 10, loco, "a.cabfront");
	}

	bool IsReverserNeutral()
	{
		return loco.GetEngineSetting("reverser") == Train.TRACTION_NEUTRAL;
	}
	
	void SetControlsState() 
	{
		if (cd.left_right) 		GetNamedControl("left_right").SetValue(1);
		else					GetNamedControl("left_right").SetValue(0);
		if (cd.krishka_1)		GetNamedControl("krishka_1").SetValue(1);
		else					GetNamedControl("krishka_1").SetValue(0);
		if (cd.krishka_2)		GetNamedControl("krishka_2").SetValue(1);
		else					GetNamedControl("krishka_2").SetValue(0);
		if (cd.kvc_automat) 	GetNamedControl("a53").SetValue(1);
		else					GetNamedControl("a53").SetValue(0);
		if (cd.avar_svet_a49)	GetNamedControl("a49").SetValue(1);
		else					GetNamedControl("a49").SetValue(0);
		if (cd.rc_1) 			GetNamedControl("rc_1").SetValue(1);
		else					GetNamedControl("rc_1").SetValue(0);
		if (cd.BPSN) 			GetNamedControl("bp").SetValue(1);
		else					GetNamedControl("bp").SetValue(0);
		if (cd.motor_compr) 	GetNamedControl("mk").SetValue(1);
		else					GetNamedControl("mk").SetValue(0);
		if (cd.als_sig) 		GetNamedControl("als").SetValue(1);
		else					GetNamedControl("als").SetValue(0);
		if (cd.ars_sig) 		GetNamedControl("ars").SetValue(1);
		else					GetNamedControl("ars").SetValue(0);
		if (cd.avar_svet) 		GetNamedControl("avar_osv").SetValue(1);
		else					GetNamedControl("avar_osv").SetValue(0);
		if (!cd.doors_locked) 	GetNamedControl("zakr_dver").SetValue(1);
		else					GetNamedControl("zakr_dver").SetValue(0);
		if (cd.svet_kabina) 	GetNamedControl("osv_kabiny").SetValue(1);
		else					GetNamedControl("osv_kabiny").SetValue(0);
		if (cd.svet_salon)		GetNamedControl("osv_salona").SetValue(1);
		else					GetNamedControl("osv_salona").SetValue(0);
		if (cd.AKB) 			GetNamedControl("batarei").SetValue(1);	
		else					GetNamedControl("batarei").SetValue(0);
		if (cd.fary)			GetNamedControl("fari").SetValue(1);
		else					GetNamedControl("fari").SetValue(0);
		if (cd.vus)				GetNamedControl("vus").SetValue(1);
		else					GetNamedControl("vus").SetValue(0);
	}
	
	void SetOpenDoorsLamps()
	{
		if (m_doorLapsInit) return;
		
		bool left_y, right_y;
		
		if (!cd.AKB or cd.doors_locked or IsReverserNeutral()) 
		{
			left_y = right_y = false;
		}
		else 
		{
			right_y = cd.left_right;
			left_y = !right_y;
		}
		
		SetMeshVisible("otkr_dver1", !left_y, 0);
		SetMeshVisible("otkr_dver2", !left_y, 0);
		SetMeshVisible("otkr_dver3", !right_y, 0);
		SetMeshVisible("otkr_dver1_y", left_y, 0);
		SetMeshVisible("otkr_dver2_y", left_y, 0);
		SetMeshVisible("otkr_dver3_y", right_y, 0);
	}
	
	int GetCurrentSpeed()
	{
		int speed = 0;
		if (loco)
		{
			speed = (int)(loco.GetVelocity() * 3.6);
			if (speed < 0)
				speed = -speed;
		}
		return speed;
	}
	
	bool IsAlsWorks()
	{
		return (cd and cd.AKB and cd.als_sig);
	}
	
	void SetArsMeshes()
	{
		if (m_arsOchChanged)
		{
			//Print("SetArsOch:"+m_arsOch);
			m_arsOchChanged = false;
			SetMeshVisible("lamp_04", m_arsOch, 0.3);
		} 
		if (m_ars0Changed)
		{
			//Print("SetArs0:"+m_ars0);
			m_ars0Changed = false;
			SetMeshVisible("lamp_0", m_ars0, 0.3);
		} 
		if (m_ars4Changed)
		{
			//Print("SetArs4:"+m_ars4);
			m_ars4Changed = false;
			SetMeshVisible("lamp_40", m_ars4, 0.3);
		} 
		if (m_ars6Changed)
		{
			//Print("SetArs6:"+m_ars6);
			m_ars6Changed = false;
			SetMeshVisible("lamp_60", m_ars6, 0.3);
		} 
		if (m_ars7Changed)
		{
			//Print("SetArs7:"+m_ars7);
			m_ars7Changed = false;
			SetMeshVisible("lamp_70", m_ars7, 0.3);
		} 
		if (m_ars8Changed)
		{
			//Print("SetArs8:"+m_ars8);
			m_ars8Changed = false;
			SetMeshVisible("lamp_80", m_ars8, 0.3);
		}
		if (m_rsChanged)
		{
			//Print("SetRS:"+m_rs);
			m_rsChanged= false;
			SetMeshVisible("lamp_rs", m_rs, 0.1);
		}
	}

	// ARS
	public void SetArsOch(bool state, bool force)
	{		
		if (!force and m_arsOch == state) return;
		m_arsOch = state;
		m_arsOchChanged = true;
	}
	// ----	
	public void SetArs0(bool state, bool force) 
	{
		if (!force and m_ars0 == state) return;
		m_ars0 = state;
		m_ars0Changed = true;
	}	
	// ----	
	public void SetArs4(bool state, bool force) 
	{
		if (!force and m_ars4 == state) return;
		m_ars4 = state;
		m_ars4Changed = true;
	}
	// ----
	public void SetArs6(bool state, bool force) 
	{
		if (!force and m_ars6 == state) return;
		m_ars6 = state;
		m_ars6Changed = true;
	}
	// ----	
	public void SetArs7(bool state, bool force) 
	{
		if (!force and m_ars7 == state) return;
		m_ars7 = state;
		m_ars7Changed = true;
	}	
	// ----	
	public void SetArs8(bool state, bool force) 
	{
		if (!force and m_ars8 == state) return;
		m_ars8 = state;
		m_ars8Changed = true;
	}

	// РС — равенство скоростей. Горит, когда частота на блок-участке на котором находится поезд и частота на впередилежащем блок-участке равны. 
	// Если впереди частота меньше, то РС гореть не будет, а будут гореть две частоты 70 и 80, к примеру. 
	// Но это при АРС типа ДНЕПР 2/6, где одновременно могут приниматься 2 частоты из 6 возможных.
	// rs
	void SetRs(bool state, bool force)
	{
		if (!force and m_rs == state) return;
		m_rs = state; 
		m_rsChanged = true;
	}

	// m_lsd
	thread void SetLsd(bool state) 
	{
	//Print("SetLsd:state="+state+",m_lsd="+m_lsd);
		if (m_lsd != state)
		{
			m_lsd = state;
			if (state)
			{
				Sleep(3);
				SetMeshVisible("lamp_lsd1", true, 0.1);
				SetMeshVisible("lamp_lsd2", true, 0.1);
			}
			else
			{
				Sleep(0.7);
				SetMeshVisible("lamp_lsd1", false, 0.1);
				SetMeshVisible("lamp_lsd2", false, 0.1);
			}
		}
	}
	// *
	// m_rk
	void SetRk(bool state)
	{
		if (m_rk != state)
		{
			if (state and cd.AKB)
				SetMeshVisible("lamp_rk", true, 0.1);
			else
				SetMeshVisible("lamp_rk", false, 0.1);
			m_rk = state;
		}
	}
	// m_rp
	void SetRp(bool state)
	{
		if (m_rp != state)
		{
			if (state and cd.AKB)
				SetMeshVisible("lamp_rp", true, 0.1);
			else
				SetMeshVisible("lamp_rp", false, 0.1);
			m_rp = state;
		}
	}
	// *
	// Лампа ЛСН. Горит, когда поезд следует по участку с кодами АЛС/АРС.
	// В реальности она может мигать или гореть нестабильно из‑за особенностей кодирования,
	// но в симуляторе это отображается как обычное включение/выключение.
	// m_lsn
	void SetLsn(bool state)
	{
		if (m_lsn != state)
		{
			if (state and cd.AKB)
				SetMeshVisible("lamp_lsn", true, 0.1);
			else
				SetMeshVisible("lamp_lsn", false, 0.1);
			m_lsn = state;
		}
	}

	// Лампа КВЦ. Показывает состояние цепей управления.
	// В реальности может загораться, мигать или гаснуть в зависимости от множества факторов,
	// включая переходные процессы. В симуляторе отображается упрощённо.
	// m_lkvc
	void SetLkvc(bool state)
	{
		if (m_lkvc != state)
		{
			if (state and cd.AKB)
				SetMeshVisible("lamp_lkvc", true, 0.1);
			else
				SetMeshVisible("lamp_lkvc", false, 0.1);
			m_lkvc = state;
		}
	}

	// Лампа ЛН. Сигнализирует о наличии кодов АЛС.
	// В реальности её работа зависит от частоты, качества сигнала и переходных процессов.
	// Например, при коде «80» лампа может гореть слабее, чем при «40».
	// В симуляторе отображается в упрощённом виде.
	// m_ln
	void SetLn(bool state)
	{
		if (m_ln != state)
		{
			if (state and cd.AKB)
				SetMeshVisible("lamp_ln", true, 0.1);
			else
				SetMeshVisible("lamp_ln", false, 0.1);
			m_ln = state;
		}
	}

	// Лампа КВД — контроль высоковольтного оборудования.
	// В реальности загорается при включении высоковольтных цепей.
	// Если лампа горит при отключённом оборудовании — это может быть неисправность,
	// например, пробой изоляции или ложное срабатывание реле.
	// На некоторых поездах это связано с работой реле РП-2.
	// m_lkvd
	void SetLkvd(bool state)
	{
		if (m_lkvd != state)
		{
			if (state and cd.AKB)
				SetMeshVisible("lamp_lkvd", true, 0.1);
			else
				SetMeshVisible("lamp_lkvd", false, 0.1);
			m_lkvd = state;
		}
	}
	// *
	// Лампа ЛВД — контроль высоковольтных цепей. 
	// В реальности она может загораться даже при кратковременном появлении напряжения,
	// то есть реагирует на очень короткие импульсы. Поэтому её работа не всегда стабильна.
	// m_lvd
	void SetLvd(bool state)
	{
		if (m_lvd != state)
		{
			if (state and cd.AKB)
				SetMeshVisible("lamp_lvd", true, 0.1);
			else
				SetMeshVisible("lamp_lvd", false, 0.1);
			m_lvd = state;
		}
	}

	// *
	// Лампа ЛКТ — контроль контакторов тяги.
	// В реальности её работа зависит от механики контакторов и переходных процессов,
	// поэтому она может загораться с задержкой или мигать при переключениях.
	// Это нормальное поведение для электромеханических систем.
	// m_lkt
	void SetLkt(bool state)
	{
		if (m_lkt != state)
		{
			if (state and cd.AKB)
				SetMeshVisible("lamp_lkt", true, 0.1);
			else
				SetMeshVisible("lamp_lkt", false, 0.1);
			m_lkt = state;
		}
	}

	// *
	// Лампа ЛСТ — контроль ступеней торможения.
	// В реальности она загорается при переходе на 6‑ю ступень тормоза,
	// то есть когда торможение достигает максимальной силы.
	// Это индикатор того, что поезд тормозит максимально интенсивно.
	// m_lst
	void SetLst(bool state)
	{
		if (m_lst != state)
		{
			if (state and cd.AKB)
				SetMeshVisible("lamp_lst", true, 0.1);
			else
				SetMeshVisible("lamp_lst", false, 0.1);
			m_lst = state;
		}
	}
// lamps
	void InitLampsAls(bool force)
	{
		SetArsOch(false, force);
		SetArs0(false, force);
		SetArs4(false, force);
		SetArs6(false, force);
		SetArs7(false, force);
		SetArs8(false, force);
		SetRs(false, force);
	}
	
	void InitLamps()
	{			
		SetLsd(false);		
		SetRk(false);
		SetRp(false);		
		SetLsn(false);		
		SetLn(false);
		SetLkvc(false);		
		SetLkvd(false);
		SetLvd(false);
		SetLkt(false);
		SetLst(false);
	}
	
	void SetLsd()
	{
		SetLsd(cd.AKB and !(cd.doorright_open or cd.doorleft_open) and !IsReverserNeutral());
	}
	
	void SetEngineSetting(string setting, float value) 
	{
		//Interface.Print("Setting=" + setting + ", value=" + value);
		loco.SetEngineSetting(setting, value);
	}
	
	void SetThrottleEngingSettings(float value)
	{
		if (!cd.rabota or m_arsStopping) value = 0;
		loco.SetEngineSetting("throttle", value);
		m_throttleEngineValue = value;
	}
	
	int GetThrottlePosition()
	{
		int position;
		float value = throttle_lever2.GetValue();

		if (value < -2.5)
			position = -3;
		else if (-2.5 <= value and value < -1.75)
			position = -2;
		else if (-1.75 <= value and value < -0.1)
			position = -1;
		else if (-0.1 <= value and value < 0.1)
			position = 0;
		else if (0.1 <= value and value < 1.75)
			position = 1;
		else if (1.75 <= value and value < 2.5)
			position = 2;
		else if (2.5 <= value)
			position = 3;

		return position;
	}
	
	thread void RealisticModeThread()
	{
		//Interface.Print("KB:" + cd.rabota);
		if (kb_works) return;
		kb_works = true;
//		Train train = loco.GetMyTrain();
		if (cd.rabota and m_train.GetAutopilotMode() == Train.CONTROL_MANUAL) 
		{
			float a = 0.0;
			bool vz1_locked = false;
			bool add = false;
			float tadd = 0.0;
			float vel;
			kv_pos_old = GetThrottlePosition();
			while (cd.rabota and m_train.GetAutopilotMode() == Train.CONTROL_MANUAL) 
			{
				/*
Interface.Print("KB=" + kv_pos + 
			"  pos=" + cposc + 
			"  ttl=" + loco.GetEngineSetting("throttle") + 
			"  f=" + loco.GetEngineParam("applied-force") + 
			"  a=" + a+ 
			"  db="+loco.GetEngineSetting("dynamic-brake")  + 
			"  ab="+loco.GetEngineSetting("loco-auto-brake"));
*/				
				Sleep(0.05);
//				train = loco.GetMyTrain();
				cm = !cm;				
								
				tadd = 0.0;
				vel = Math.Fabs(loco.GetVelocity() * 3.6);
				if (m_arsStopping) kv_pos = -3;
				else			   kv_pos = GetThrottlePosition();

				if (kv_pos_old >= 0 and kv_pos < 0)
				{ 
					Sleep(0.5);
					SetLampsOnThrottleDown();
				}
				else if (kv_pos_old < 0 and kv_pos >= 0)
				{
					Sleep(0.5);
					SetLampsOnThrottleUp();
				}

				kv_pos_old = kv_pos;

				if (!m_arsStopping)
				{
					if (throttle_lever2.GetValue() > 0) kv_pos = throttle_lever2.GetValue() + 0.3;
					if (throttle_lever2.GetValue() < 0) kv_pos = throttle_lever2.GetValue() - 0.3;
					if (kv_pos > 3) kv_pos = 3;
					if (kv_pos < -3) kv_pos = -3;
				}

				if (vel > 0.1)
				{
					if (vz1_locked) SetEngineSetting("loco-auto-brake", 100);
					if (kv_pos < -1 and cposc > 16 and a > -0.4) SetEngineSetting("loco-auto-brake", 100);
				}

				if (kv_pos == 0)
				{
					cpos = 1;
					cposc = 1;

					SetThrottleEngingSettings(0);
					SetEngineSetting("dynamic-brake", 0);
					SetLampsByThrottlePos(0);
				}
				if (kv_pos == 1)
				{
					SetEngineSetting("loco-auto-brake", 0);
					SetEngineSetting("dynamic-brake", 0);
					SetLampsByThrottlePos(1);
					if (cpos == 0) cposc = 1;
					if (cposc > 0) cpos = cposc;
				}
				if (kv_pos == 2 and cm)
				{
					cpos = (vel / 35.0) * 24 + 6;
					SetLampsByThrottlePos(2);
					if (cposc < 6) cposc = 6;
					if (cpos > 32) cpos = 32;
					if (cposc < cpos)++cposc;
					if (cposc < 32 and loco.GetEngineParam("applied-force") < 33000 and vel < 25) tadd = 8.0;
				}
				if (kv_pos == 3 and cm)
				{
					SetLampsByThrottlePos(3);
					if (cpos < 32) cpos = (vel / 35.0) * 20 + 6;
					if (cpos >= 32) cpos = 32 + (vel - 32) * 4 / 33.0;
					if (cpos > 36) cpos = 36;
					if (cposc < cpos)++cposc;

					if (cposc < 36 and loco.GetEngineParam("applied-force") < 33000 and vel < 30) tadd = 8.0;
				}
				if (kv_pos > 0)
				{
					float ttl = 0;
					if (vel > 3.0) vz1_locked = false;
					SetEngineSetting("loco-auto-brake", 0);

					if (cposc == 1) ttl = 1;
					if (cposc <= 32) ttl = 1 + (cposc / 32.0) * 3.0;
					if (cposc > 32) ttl = 4 + ((cposc - 32) / 4.0);

					if (cpos - cposc > 0 and cpos - cposc < 7) ttl = 8;

					if (!ars_disables_sch) SetThrottleEngingSettings(ttl + tadd);
				}

				a = (-0.06 - cposc * 0.17 / 18.0) * (vel - (37 - cposc * 35 / 18.0));
				if (a > 0) a = 0;

				if (kv_pos == -1)
				{
					Sleep(1);
					SetEngineSetting("dynamic-brake", 2);
					SetThrottleEngingSettings(0.01);
					SetLampsByThrottlePos(-1);
					if (!vz1_locked) SetEngineSetting("loco-auto-brake", 0);
					if (cposc == 1 and a < -0.4) a = -0.4;
					add = false;
				}
				if (kv_pos == -2)
				{
					if (cm)
					{
						SetEngineSetting("dynamic-brake", 2);
						SetThrottleEngingSettings(0.01);
						SetLampsByThrottlePos(-2);
						if (a > -1.07 and !add and cposc < 18)
						{
							add = true;
							cposc++;
						}
						if (cposc == 1 and a < -1.07) a = -1.07;
						add = true;
					}
				}
				if (kv_pos == -3)
				{
					if (cm)
					{
						cpos = 18; // 18 - (vel - 10)*18 / 55;
						SetLampsByThrottlePos(-3);
						if (cpos > 18) cpos = 18;
						if (cpos < 0) cpos = 0;
						if (a > -1.07 and cposc < 18) cposc++;
						if (cposc > 17 and a > -0.8) SetEngineSetting("loco-auto-brake", 100);
					}
				}
				if (kv_pos < 0)
				{
					if (vel < 1 and kv_pos < -1 and cposc > 17) vz1_locked = true;
					if (a < -1.2) a = -1.2;
					if (a > 0) a = 0;
					SetThrottleEngingSettings(-a);
					int logv = 1;
					if (loco.GetVelocity() < 0) logv = -1;
					if (!loco.GetDirectionRelativeToTrain()) logv = -logv;
					if (logv > 0) m_train.AddVelocity(a * 0.05);
					else 	      m_train.AddVelocity(-a * 0.05);
				}
			}
		}
		SetEngineSetting("dynamic-brake", 0);
		SetThrottleEngingSettings(0);
		kb_works = false;
	}
	
	thread void DetectAutopilotThread()
	{
		bool autopilot = m_train.GetAutopilotMode() != Train.CONTROL_MANUAL;
		if (m_train.GetTrainVelocity() and autopilot)
		{
			//SetSimpleMode(true);
			if (loco == m_train.GetFrontmostLocomotive())
			{
				m_train.SetHeadlightState(true);
				SetPowerOn();				
			}
			else
			{	  
				SetPowerOff();	
			}
		}
		if (cd.m_simpleMode or autopilot) SimpleModeThread();
		else							  RealisticModeThread();
	}
	
	bool m_BrakeSounderThread;
	
	thread void BrakeSounderThread()
	{
		if (m_BrakeSounderThread) return;
		m_BrakeSounderThread = true;
		float old_vz1st = 0.0;
		float new_vz1st = 0.0;
		while (!cd.m_simpleMode)
		{
			new_vz1st = loco.GetEngineSetting("loco-auto-brake");

			if (new_vz1st != old_vz1st)
			{
				if (new_vz1st < old_vz1st)
				{
					PlaySound("vz1_o.wav");
					SetRp(true);
					Sleep(0.5);
					SetLsn(true);
					Sleep(1.5);
					SetRp(false);
					Sleep(0.5);
					SetLsn(false);
					SetLst(false);
				}
				else if (new_vz1st > old_vz1st)
				{
					PlaySound("vz1_t.wav");
					Sleep(1.5);
					SetLst(true);
				}
				old_vz1st = loco.GetEngineSetting("loco-auto-brake");
			}
			else Sleep(0.5);
		}
		m_BrakeSounderThread = false;
	}

	void Check_Main_State()
	{		
		cd.rabota = (!cd.m_simpleMode and cd.BPSN and cd.AKB and cd.doors_locked and cd.kvc_automat and cd.motor_compr);
		if (!kb_works and cd.rabota)
			RealisticModeThread();
	}

	void UpdateSpeedIndicators()
	{
		int speed = GetCurrentSpeed();
		int temp = speed / 10;

		if (cd.AKB)
		{
			SetFXTextureReplacement("num1", textures, temp);
			SetFXTextureReplacement("num2", textures, speed - temp * 10);
		}
		else
		{
			SetFXTextureReplacement("num1", null, 0);
			SetFXTextureReplacement("num2", null, 0);
		}
	}
	
	thread void NoisePlay()
	{
		float ve_ty;
		while(1)
		{
			ve_ty=Math.Fmin(Math.Fabs(loco.GetVelocity() / 50.0), 0.4);
			if(ve_ty>0.05)
				World.PlaySound(GetAsset(),"sound/noise.wav", ve_ty, 40, 220, loco, "a.bog0");
			Sleep(4.3);
		}
	}

	thread void PlayStykSound(int SampleNum)
	{
		World.PlaySound(GetAsset(),"sound/styk" + SampleNum + ".wav", 0.5, 40, 220, loco ,"a.bog0");
		Sleep(0.001);		
	}

	thread void StykPlay()
	{
		float spd = Math.Fabs(loco.GetVelocity());
		if (spd < 1)
			return;

		int SampleNum = 1;
		SampleNum = Math.Rand(1,6);
		PlayStykSound(SampleNum);
		Sleep(2.1/spd);
		PlayStykSound(SampleNum);

		Sleep(16.0/spd);

		SampleNum = Math.Rand(1,6);
		PlayStykSound(SampleNum);
		Sleep(2.1/spd);
		PlayStykSound(SampleNum);
	}
	
	thread void Styk()
	{
		float spd = 0.0;
		float tcorr = 0.1;
		int cls = 0;
		while(1)
		{
			spd = Math.Fabs(loco.GetVelocity());
			if (spd > 1)
				tcorr = tcorr + spd;
			Sleep(1);

			if (Math.Rand(0,100) < 30)
				cls = Math.Rand(0,3);

			if (m_train.GetAutopilotMode() == 2) return;

			if (spd > 1)
			{
				if (cls == 0 and tcorr > 25)
				{
					tcorr = 0;
					StykPlay();
				}
				if (cls == 1 and tcorr > 12.5)
				{
					tcorr = 0;
					StykPlay();
				}
				if (cls == 2 and tcorr > 100)
				{
					tcorr = 0;
					StykPlay();
				}
			}
		}
	}

	thread void SpeedThread()
	{
		if (m_SpeedThread) return;
		m_SpeedThread = true;
		int currentSpeed = 0;
		int nextSpeed = 0;
		UpdateSpeedIndicators();
		while (cd.AKB)
		{
		// update speedometer
			currentSpeed =  GetCurrentSpeed();
			if (nextSpeed != currentSpeed or currentSpeed == 0)
			{
				UpdateSpeedIndicators();
			}
			nextSpeed = GetCurrentSpeed();
			Sleep(0.3);
		}
		m_SpeedThread = false;
		UpdateSpeedIndicators();
		SetLsd(false);
		SetLkt(false);
	}
	
	thread void ArsStartThread()
	{
		if (m_arsStart) return;	
		m_arsStart = true; 
		Sleep(0.05);
		SetRk(true); 
		Sleep(0.05);
		SetRp(true); 
		SetLsn(true);
		Sleep(0.05);
		SetLkvd(true);
		SetLst(true); 
		Sleep(0.05);
		SetLkvc(true);
		SetLkt(true);
		while (m_arsStart)
		{
			PlaySound("ARSsig.wav");
			Sleep(0.35);
		}
		PlaySound("ARSend.wav");
		SetLkvd(false);
		Sleep(0.15);
		SetLkvc(false);	
		Sleep(0.20);
		SetRk(false);	
		Sleep(0.30);
		SetRp(false);
		Sleep(0.35);	
		SetLsn(false);	
		Sleep(0.15);
		SetLst(false);
	}

	bool m_CompressorThread;
	thread void CompressorThread() 
	{
		if (m_CompressorThread) return;
		m_CompressorThread = true;
		while (!cd.m_simpleMode and m_CompressorThread)
		{
			if (cd.motor_compr) PostMessageToVehicles("MK_on");

			int N_cikle = Math.Rand(0, 5);
			int i = 0;

			while (i < N_cikle) // обозначает количество циклов			
			{
				Sleep(60);
				i++;
			}

			PostMessageToVehicles("MK_off");

			N_cikle = Math.Rand(15, 30);
			i = 0;

			while (i < N_cikle)
			{
				Sleep(60);
				i++;
			}
		}
		PostMessageToVehicles("MK_off");
		m_CompressorThread = false;
	}
	
	bool m_ReverserThread;
	thread void ReverserThread()
	{
		if (m_ReverserThread) return;
		m_ReverserThread = true;
		Train train;
		int revState = -1,
			revStateNew;
		while (true)
		{
			revStateNew = loco.GetEngineSetting("reverser");
			if (revStateNew != revState) {				
				SetOpenDoorsLamps();
				if (revState >= 0)
				{
					if (cd.AKB) PlaySound("rev.wav");
					else		PlaySound("kv.wav");
				}
				UpdateLightsState();				
				if (cd.AKB and revStateNew != Train.TRACTION_NEUTRAL) {
					SetFirstLoco();
					Sleep(0.3);
					SetLsd(!(cd.doorright_open or cd.doorleft_open));
				}
				else 
				{					
					Sleep(0.3);
					SetLsd(false);
				}
				
				SetLn(cd.AKB and revStateNew == Train.TRACTION_FORWARD);
				revState = revStateNew;				
			}
			Sleep(0.5);
		}
		m_ReverserThread = false;
	}
	
	public void Update()
	{
		inherited();
		
		if (!cd or !IsActive()) return;
		SetArsMeshes();
		float lightness;
		if (cd.svet_kabina and cd.AKB) lightness = 1.0;
		else
		{
			lightness = Math.Fabs(World.GetGameTime() - 0.5) * 2.1;
			if (lightness < 0.2 or loco.IsInTunnel()) lightness = 0.12;
		}
		SetCabLightIntensity(lightness);
		if (!m_ReverserThread)
			SetLsd();
	}
	
	MyCabinData GetOppositeCabinData()
	{
		Locomotive curLoco;
		if (m_isFrontmost) curLoco = loco;
		else 			   curLoco = m_train.GetFrontmostLocomotive();

		return cast<MyCabinData>(cd);
	}
	
	thread void InitDoorsButtons() 
	{
		m_doorLapsInit = true;
		SetMeshVisible("otkr_dver1_y", true, 0);
		SwapTextureOnMesh("otkr_dver1_y", "001 pol.texture","001 yellow_on.texture");
		Sleep(1);
		SetMeshVisible("otkr_dver1_y", false, 0);
		SetMeshVisible("otkr_dver1", true, 0);
		SetMeshVisible("otkr_dver2", true, 0);
		SetMeshVisible("otkr_dver3", true, 0);
		m_doorLapsInit = false;
	}
	
	void SyncDoorsState()	
	{
		MyCabinData ccd = GetOppositeCabinData();
		if (ccd) 
		{
			cd.doorleft_open  = ccd.doorright_open;
			cd.doorright_open = ccd.doorleft_open;
		}
		SetLsd();
	}
//===========================================================================================================			
	void SyncStateOnInit()
	{
//Print("SyncStateOnInit");
		MyCabinData ccd = GetOppositeCabinData();
		if (ccd) {
			cd.m_simpleMode = ccd.m_simpleMode;
			cd.AKB = ccd.AKB;
			cd.BPSN = ccd.BPSN;
			cd.rc_1 = ccd.rc_1;
			cd.fary = ccd.fary;
			cd.vus = ccd.vus;
			if (cd.m_simpleMode) 
			{
				SetFirstLoco();
				cd.kb = ccd.kb;				
				cd.doors_locked = ccd.doors_locked;
				cd.left_right = ccd.left_right;
				cd.svet_kabina = ccd.svet_kabina;
				cd.svet_salon = ccd.svet_salon;
				cd.motor_compr = ccd.motor_compr;
				cd.ars_sig = ccd.ars_sig;
				cd.als_sig = ccd.als_sig;
				cd.avar_svet_a49 = ccd.avar_svet_a49;
				cd.avar_svet = ccd.avar_svet;
				cd.krishka_1 = ccd.krishka_1;
				cd.krishka_2 = ccd.krishka_2;
			}
		}		
	}
	
	void OnThrottleLever(float p_value) {
		if (p_value >= 2.5) {
			throttle_lever2.SetText(GetAsset().GetStringTable().GetString("kv3"));
		} //else if
		else if (p_value >= 1.5) {
			throttle_lever2.SetText(GetAsset().GetStringTable().GetString("kv2"));
		} //else if
		else if (p_value >= 0.5) {
			throttle_lever2.SetText(GetAsset().GetStringTable().GetString("kv1"));
		} //else if
		else if (p_value >= -0.5) {
			throttle_lever2.SetText(GetAsset().GetStringTable().GetString("kv0"));
		} //else if
		else if (p_value >= -1.5) {
			throttle_lever2.SetText(GetAsset().GetStringTable().GetString("kv-1"));
		} //else if
		else if (p_value >= -2.5) {
			throttle_lever2.SetText(GetAsset().GetStringTable().GetString("kv-2"));
		} //else if
		else {
			throttle_lever2.SetText(GetAsset().GetStringTable().GetString("kv-3"));
		} //else

		if (Math.Fabs(p_value) < 0.1) throttle_lever2.SetValue(0.0);
	}	
		
	void ApplyOther() 
	{
		string name;
		bool value;
		Soup other = cd.other;
		int i, len = other.CountTags();
		for (i = 0 ; i < len; i++) 
		{
			name = other.GetIndexedTagName(i);
			value = other.GetNamedTagAsBool(name);
			GetNamedControl(name).SetValue(1);
		}		
	}
	
	void ApplyCD() 
	{
		InitDoorsButtons();
		SetControlsState();
		BatteryChanged(true);
		GetNamedControl("trainbrake_lever").SetValue(cd.trainbrake_lever);
		GetNamedControl("reverser_lever").SetValue(loco.GetEngineSetting("reverser"));
		throttle_lever2.SetValue(cd.kb);
		OnThrottleLever(cd.kb);
		SetHeadlightData();
		ApplyOther();
		Check_Main_State();
		UpdateLightsState();
	}
	
	void SetTrainEventHandlers() 
	{
		Sniff(m_train,"Train","NotifyHeadlights", true);
		Sniff(m_train,"Train","StartedMoving", true);
		Sniff(m_train,"Train","BrakeLightChanged", true);
//		Sniff(m_train, "CTRL", null, true);
		Sniff(m_train, "HorLift", null, true);
		//Sniff(m_train, "Train", null, true);
		AddHandler(me, "Train", "NotifyHeadlights", "OnMessageFromTrain");	
		AddHandler(me, "Train", "StartedMoving", "OnMessageFromTrain");	
		AddHandler(me, "Train", "BrakeLightChanged", "OnMessageFromTrain");	
	//AddHandler(me, "Train", null, "OnMessageFromTrain");	
		AddHandler(me, "Cab", null, "OnCabMessage");
		AddHandler(me, "HorLift", null, "OnMessageFromTrain");	
//		AddHandler(me, "Object", "Leave", "OnLeaveSignal");
	}
		
	void SetNewCabinData() 
	{
		cd = new MyCabinData();
		loco.SetCabinData(cd);
		cd.other = Constructors.NewSoup();		
	}
	
	public void Attach(GameObject obj) 
	{
		inherited(obj);
		
		if (!IsActive()) return;
		m_cyriLoco = cast<CyriScriptSecondary>(loco);
		m_isFrontmost = (loco == m_train.GetFrontmostLocomotive());
		Print("Attach:m_isFrontmost"+m_isFrontmost+",m_cyriLoco="+!!m_cyriLoco);
		m_alsThread_LocoChanged = true;
		m_train = loco.GetMyTrain();

		SetTextureSelfIllumination("pult.texture.txt", 1, 0, 0);
		SetTextureSelfIllumination("pult.jpg", 1, 0, 0);
		SetFXNameText("als_lcd", "99");
		CompressorThread();
		BrakeSounderThread();
		
		// Cabin Sway
		//Vehicle vehicle = cast<Vehicle> obj;
		loco.SetHeadlightColor(0.1, 0.1, 0.05);
		loco.SetRollBasedOnTrack(0.07);
		loco.SetCabinSwayAmount(40.0);

		cd = cast<MyCabinData>(loco.GetCabinData());
		if (!cd) 
		{ 
			SetNewCabinData();
			SyncDoorsState();
		}
		
		InitLampsAls(true);
		SyncStateOnInit();
		ApplyCD();
		m_throttleEngineValue = loco.GetEngineSetting("throttle");
		Check_Main_State();
		Als_Thread();
		SetTrainEventHandlers();
		if (m_train.GetTrainVelocity()) DetectAutopilotThread();
		ReverserThread();
		if (m_cyriLoco) Styk();
	}

	void PostMessageToVehicles(string cmd) 
	{
		Print("PostMessageToVehicles:cmd="+cmd+",m_cyriLoco="+!!m_cyriLoco);
		if (m_cyriLoco)
		{
			if (cmd == "MK_on" or cmd == "MK_off" or cmd == "mode_request") 
			{
				loco.PostMessage(loco, "FromCab", cmd, 0);
			}
			else
			{		
				Vehicle v;
				Vehicle[] vehicles = m_train.GetVehicles();
				int i, len = vehicles.size();
				bool fary_on  = cmd == "fary_on",
					 fary_off = cmd == "fary_off";
				if (fary_on or fary_off)
				{
					if ((fary_on and cd.fary_sent) or (fary_off and !cd.fary_sent)) return;
					cd.fary_sent = fary_on;
					loco.PostMessage(vehicles[0], "FromCab", cmd, 0);
					loco.PostMessage(vehicles[len-1], "FromCab", cmd, 0);
				}
				else 
				{
					bool salon_on  = cmd == "salon_on",
						 salon_off = cmd == "salon_off";
					if (salon_on or salon_off)
					{
						if ((salon_on and cd.svet_salon_sent) or (salon_off and !cd.svet_salon_sent)) return;
						cd.svet_salon_sent = salon_on;
					}					
					
					for (i = 0; i < len; i++) loco.PostMessage(vehicles[i], "FromCab", cmd, 0);
				}
			}
		}
		else
		{
			Vehicle[] vehicles = m_train.GetVehicles();		
			int i, len = vehicles.size();
			for (i = 0; i < len; i++) loco.PostMessage(vehicles[i], "Metro717", cmd, 0.0);
		}
	}

	void SetAls(int alsCode, int alsCode_next, bool autoblocking)	
	{
//Print("alsCode="+alsCode+",alsCode_next="+alsCode_next+",autoblocking="+autoblocking);
		int als = alsCode;
		if (als < 0) als = alsCode_next;
		bool och = (als == ALS_OC);
		SetArsOch(och, false);
		if (och)
		{
			SetArs0(false, false);
			SetArs4(false, false);
			SetArs6(false, false);
			SetArs7(false, false);
			SetArs8(false, false);
			SetRs(false, false);
		}
		else 
		{
			bool alsNext_0 = alsCode_next == ALS_0 or alsCode_next == ALS_AO;
			bool showDop = !autoblocking and
							alsCode_next != ALS_OC and 
							alsCode_next < als;

			bool als_0 = als == ALS_0 or als == ALS_AO,
				 rs    = autoblocking and alsCode_next >= als;

//Print("SetAls::alsCode="+alsCode+",alsCode_next="+alsCode_next+",autoblocking="+autoblocking+",showDop="+showDop+",rs="+rs);
			SetArs0(als_0 or (showDop and alsNext_0), false);
			SetArs4(als == ALS_40 or (showDop and alsCode_next == ALS_40), false);
			SetArs6(als == ALS_60 or (showDop and alsCode_next == ALS_60), false);
			SetArs7(als == ALS_70 or (showDop and alsCode_next == ALS_70), false);
			SetArs8(als == ALS_80, false);
			SetRs(rs, false);
		}
	}
	
	thread void ArsStopThread()
	{
		if (m_arsStopping) return;		
//Print("ArsStopThread");
		m_arsStopping = true;
		SetLkvd(true);
		PlaySound("ARSsig.wav");
        SetThrottleEngingSettings(0);
        SetEngineSetting("dynamic-brake", 2);
		PlaySound("ARSsig.wav");
		Sleep(0.4);
		PlaySound("ARSsig.wav");
		Sleep(0.6);
		if (m_passedRed or GetCurrentSpeed() > m_speedLimit)
        {
			SetEngineSetting("dynamic-brake",2);
			SetEngineSetting("loco-auto-brake",100);
			while (m_arsStopping)
			{
				PlaySound("ARSsig.wav");
				Sleep(0.4);
				if (cd.m_simpleMode) {
					if (m_passedRed) {
						if (GetCurrentSpeed() == 0) break;
					}
					else if (GetCurrentSpeed() < m_speedLimit) break;
				}
			}
		}
		PlaySound("ARSend.wav");
		SetLkvd(false);
		SetEngineSetting("dynamic-brake", 0);
		SetEngineSetting("loco-auto-brake", 0);
		m_arsStopping = m_passedRed = false;
		m_speedLimit = 1000;
//Print("ArsStopThread-end::m_arsStopping="+m_arsStopping);	
	}
	
	void Ars() {
//Print("Ars::m_passedRed="+m_passedRed+",GetCurrentSpeed()="+GetCurrentSpeed()+",m_speedLimit="+m_speedLimit);
		if (!m_arsStopping and (m_passedRed or GetCurrentSpeed() > m_speedLimit))
		{
//Print("Ars:"+GetCurrentSpeed()+",m_speedLimit="+m_speedLimit);
			ArsStopThread();
		}
	}

	int CalcSpeedLimit(int alsCode, int alsCode_next, bool ps) //mute
	{
		if (ps) return 20;
		int als = alsCode;
		if (als < 0) als = alsCode_next;
		if (als < 0 or als == ALS_0 or als == ALS_OC) return 20;
		if (als == ALS_AO) return 0;
		return als * 10;
	}

	thread void Als_Thread() 
	{
		if (m_ALSG) return;
		m_ALSG = true;
		StringTable ST = GetAsset().GetStringTable();
		GSTrackSearch GSTS;
		MapObject mo;
		float distance;
		int  alsCode = -1, alsCode_next = -1;
		bool autoblock, rs, ps, nofr;
		bool isFrontmost;
		Locomotive curLoco;
		Signal signal;

		while (cd.AKB and cd.als_sig)
		{
			Sleep(0.5);
			curLoco = m_train.GetFrontmostLocomotive();
			bool isFrontmost = (loco == curLoco);
			Print("Als_Thread::isFrontmost="+isFrontmost);
			if (m_alsThread_LocoChanged or isFrontmost != m_isFrontmost)
			{
				Print("Als_Thread:m_alsThread_LocoChanged");
				m_alsThread_LocoChanged = false;
				m_isFrontmost = isFrontmost;
				alsCode = alsCode_next = -1;
				m_nextSignal = null;
			}
			if (m_HorLiftDoorsOpened) 
			{
				SetAls(0, 0, false);
			}
			else 
			{
				int  midLength = curLoco.GetLength() / 2;
				bool bVehicle = false, 
					 bSignal = false;			
				
				GSTS = curLoco.BeginTrackSearch(curLoco.GetDirectionRelativeToTrain());
				while (true) 
				{
					mo = GSTS.SearchNext();
					if (mo) distance = GSTS.GetDistance() - midLength;
					if (!mo or distance > 1500)
					{
						m_speedLimit = 20;
						alsCode_next = alsCode = ALS_OC;
						break;
					}
					if (mo.isclass(Vehicle)) 
					{
						bVehicle = true;
						m_speedLimit = 20;
						alsCode_next = alsCode = ALS_0;
						m_nextSignal = null;
						break;
					}
					if (mo.isclass(Signal) and GSTS.GetFacingRelativeToSearchDirection()) 
					{							
						Soup props = mo.GetProperties();
						if (props.GetNamedTag("MSig-type") != "" and !props.GetNamedTagAsBool("repeater", false))
						{
							signal = cast<Signal>(mo);
							if (!signal) continue;
							bSignal = true;
							if (signal != m_nextSignal) 
							{
								alsCode = alsCode_next;
								m_nextSignal = signal;
								m_passedRed = alsCode == ALS_AO;
							}
							
							if (m_passedRed and !ps)
							{
								alsCode = alsCode_next = ALS_0;
							}
							else 
							{
								alsCode_next = props.GetNamedTagAsInt("MSig-als-fq");
								if (alsCode_next == ALS_OC and alsCode >= ALS_40 and signal.GetSignalState() == signal.RED)
									alsCode_next = ALS_0;
								ps = props.GetNamedTagAsBool("ps", false);
								nofr = props.GetNamedTagAsBool("no-fr", false);
								if (!ps) 
								{
									int  midLength = curLoco.GetLength() / 2;
									if (distance - midLength  < 1) alsCode = alsCode_next;
								}
								autoblock = props.GetNamedTagAsInt("autoblock");
								//Print("props::alsCode="+alsCode+",alsCode_next="+alsCode_next+",autoblock="+autoblock+",signal="+signal.GetName()+",distance="+GSTS.GetDistance());
								if (!m_arsStopping) 
								{
									if (nofr) m_speedLimit = Math.Max(signal.GetSpeedLimit() * Train.MPH_TO_KPH, 20); 
									else	  m_speedLimit = CalcSpeedLimit(alsCode, alsCode_next, ps);
									//Print("m_speedLimit="+m_speedLimit);
								}
							}							
							break;
						}
					}						
				}
				if (!bVehicle and !bSignal) 
				{
					m_nextSignal = null;
					m_speedLimit = 20;
					alsCode_next = alsCode = ALS_OC;
				}
			}			
			//Print("2::m_passedRed="+m_passedRed+",speedLimit="+speedLimit+",m_speedLimit="+m_speedLimit+",alsCode="+alsCode);
			
			SetAls(alsCode, alsCode_next, autoblock);
			if (m_train.GetAutopilotMode() == Train.CONTROL_MANUAL and (cd.m_simpleMode or cd.ars_sig))
				Ars();
		}
		InitLampsAls(false);
		m_ALSG = false;
	}

	void SetThrottle(int n)
	{
		PlaySound("kv.wav");
		if (!cd.rabota) SetThrottleEngingSettings(0);
		else 			SetThrottleEngingSettings(2);
		loco.SetEngineSetting("throttle", m_throttleEngineValue);
		bool  changed = false;
		float value = throttle_lever2.GetValue();
		if (n > 0)	
		{
			if (value < KB_X3)	
			{
				changed = true;
				value = value + 1.2;
				if (value > KB_X3) value = KB_X3;
			}
		}
		else if (n < 0)	
		{
			if (value > KB_T2) 	
			{
				changed = true;
				value = value - 1.2;
				if (value < KB_T2) value = KB_T2;
			}
		}
		else if (value != KB_0)	
		{
			changed = true;
			value = KB_0;
		}		
		if (changed) 
		{
			throttle_lever2.SetValue(value);
			PlaySound("kv.wav");
			//SetNewLabel();
			OnThrottleLever(value);
		}
	}

	thread void LockKB(void) 
	{
		throttle_lever2.SetLocked(false);
		throttle_lever2.SetLocked(false);
	}

	void UpdateLightsState(Vehicle v, bool isFirst, bool isLast) 
	{
		bool state = cd.AKB and cd.fary;
		if (cd.m_simpleMode) state = state and m_train.GetHeadlightState();
		
		if (m_cyriLoco) 
		{
			if (!isLast)
			{
				if (cd.AKB and cd.fary)
				{
					PostMessageToVehicles("fary_on");
					m_train.SetHighBeams(cd.vus);
				}
				else
				{
					PostMessageToVehicles("fary_off");
					m_train.SetHighBeams(false);
				}
			}
			if (cd.svet_salon) PostMessageToVehicles("salon_on");
			else 			   PostMessageToVehicles("salon_off");
		}
		else 
		{
			bool fm, fv, fr;
			if (isFirst) 
			{
				bool isNeutralPos = IsReverserNeutral(),
					vus = state and cd.vus and m_train.GetHighBeams();
				fm = state and !isNeutralPos;
				fv = fm and vus;
				fr = state and isNeutralPos;
			}
			else if (isLast) 
			{
				fm = fv = false;
				fr = state;			
			}
			else 
			{
				fm = fv = fr = false;
			}
			v.SetMeshVisible("fara_0", fm, 0);
			v.SetMeshVisible("fara_1", fv, 0);
			v.SetMeshVisible("fara_2", fv, 0);
			v.SetMeshVisible("fara_3", fv, 0);
			v.SetMeshVisible("fara_4", fv, 0);
			v.SetMeshVisible("fara_5", fm, 0);
			v.SetMeshVisible("buf_red_r", fr, 0);
			v.SetMeshVisible("buf_red_l", fr, 0);
		}
	}
	
	void UpdateLightsState() 
	{
		if (m_cyriLoco) return;
		Vehicle first = m_train.GetFrontmostLocomotive();
		if (first != loco) return;
		Vehicle[] vehicles = m_train.GetVehicles();
		int i, len = vehicles.size();
		Vehicle v;		
		for (i = 0; i < len; i++) 
		{
			v = vehicles[i];
			UpdateLightsState(v, i == 0, i == len-1);
		}
	}
	
	void SetLampsByThrottlePos(int pos)
	{
		switch (pos)
		{
			case -3:
				SetRk(true);
				SetLst(true);
				SetLvd(false);
				break;
			case -2:
				SetRk(true);
				SetLst(false);
				SetLvd(false);
				break;
			case -1:
				SetRk(false);
				SetLst(false);
				SetLvd(false);
				break;
			case 0:
				SetRk(false);
				SetLvd(false);
				SetLst(false);
				break;
			case 1:
				SetRk(false);
				SetLvd(true);
				SetLst(false);
				break;
			case 2:
				SetRk(true);
				SetLvd(true);
				SetLst(false);
				break;
			case 3:
				SetRk(true);
				SetLvd(true);
				SetLst(false);
				break;
			default:
				break;
		}
		SetBrakeLight(pos);
	}
	void SetLampsOnThrottleDown()
	{
		SetLsn(true);
		Sleep(0.1);
		SetRp(true);
		Sleep(0.5);
		SetRp(false);
		Sleep(0.3);
		SetLsn(false);
	}
	
	void SetLampsOnThrottleUp()
	{
		SetLsn(true);
		Sleep(0.1);
		SetRp(true);
		Sleep(0.3);
		SetRp(false);
		Sleep(0.2);
		SetLsn(false);
	}
	
	define int MaxCount = 6;
	thread void SimpleModeThread()
	{
		if (m_simpleModeThread) return;
		m_simpleModeThread = true;
		while (cd.m_simpleMode and !cd) Sleep(1);		
		float speed = 0, prev_speed = -1000, delta;
		int throttleValue = 0, newValue = 0, count = 0;
		CabinControl reverser = GetNamedControl("reverser_lever");
		while (cd.m_simpleMode or m_train.GetAutopilotMode() != Train.CONTROL_MANUAL)
		{
			speed = loco.GetVelocity();
			if (prev_speed > -1000)
			{
				if (speed == 0)
				{
					if (!cd.kb)
					{
						Sleep(1);
						SetLampsByThrottlePos(0);
						throttle_lever2.SetValue(0);
						throttleValue = count = 0;
					}					
				}
				else
				{
					delta = speed - prev_speed;
					if (speed > 0)	
					{
						reverser.SetValue(Train.TRACTION_FORWARD);
					}
					else
					{
						reverser.SetValue(Train.TRACTION_REVERSE);
						delta = -delta;
					}
					if (delta > -0.01 and delta < 0.01) delta = 0;
//Print("SimpleModeThread:delta="+delta);
					if (delta > 0)
					{
						if (delta > 0.2) newValue = 3;
						else if (delta > 0.15) newValue = Math.Max(newValue, 2);
						else newValue = Math.Max(newValue, 1);
						if (throttleValue <= 0) count = MaxCount - 1;						
						if (++count == MaxCount)
						{
							count = 0;
							if (newValue > throttleValue)
							{
								if (throttleValue <= 0) SetLampsOnThrottleUp();
								throttleValue = newValue;
								throttle_lever2.SetValue(throttleValue);
								SetLampsByThrottlePos(throttleValue);
								cd.kb = 0;							
							}
						}
					}
					else if (delta < 0)
					{
						if (throttleValue >= 0) count = MaxCount - 1;
						if (delta < -0.8) newValue = -3;
						else if (delta < -0.65) newValue = Math.Min(newValue, -2);
						else newValue = Math.Min(newValue, -1);
						if (++count == MaxCount)
						{
							count = 0;
							if (newValue < throttleValue)
							{
								if (throttleValue >= 0) SetLampsOnThrottleDown();
								throttleValue = newValue;
								SetLampsByThrottlePos(throttleValue);
								throttle_lever2.SetValue(throttleValue);
								cd.kb = 0;							
							}
						}
					}
					else
					{
						if (throttleValue != 0 and ++count == MaxCount)
						{
							SetLampsByThrottlePos(0);
							throttleValue = count = 0;
							throttle_lever2.SetValue(0);							
						}						
					}										
				}
			}			
			prev_speed = speed;			
			Sleep(0.5);
		}
		m_simpleModeThread = false;
	}	
	
	void  SetSimpleMode(bool value)	
	{		
		if (cd.m_simpleMode == value) return;
		MyCabinData ccd;
		Locomotive l;
		Vehicle[] vehicles = m_train.GetVehicles();
		int i, len = vehicles.size();
		for (i = 0; i < len; i++) 
		{
			l = cast<Locomotive>(vehicles[i]);
			if (l) 
			{
				ccd = cast<MyCabinData>(l.GetCabinData());
				if (ccd) ccd.m_simpleMode = value;
			}
		}
		Check_Main_State();
		if (value) 
		{
			SimpleModeThread();
		}
		else 
		{
			PostMessage(null, "DriverMode", "Realistic", 0.2);
			RealisticModeThread();
			BrakeSounderThread();
			CompressorThread();
		}
	}	
	
	void SetBrakeLight(int throttlePos) 
	{
		if (!cd.AKB) 			  SetLkt(false);
		else if (throttlePos < 0) SetLkt(true);
		else					  SetLkt(loco.GetBrakeCylinderPressure() > 0.001300);
	}
	
	void SetTrainPowerState(bool powerOn) 
	{
		if (m_train.GetTrainVelocity()) return;		
	Print("SetTrainPowerState:"+cd.m_simpleMode);	
		if (powerOn)
		{
			SetFirstLoco();
			SetPowerOn();
		}
		else 
		{
			SetPowerOff();
		}
	}
	
	void  SetHeadlightData()
	{
		if (!cd.m_simpleMode) return;
		bool headlight = m_train.GetHeadlightState();
		Print("SetHeadlightData:headlight="+headlight+",cd.AKB="+cd.AKB+",IsReverserNeutral()="+IsReverserNeutral());
		if (headlight) 
		{
			if (!cd.AKB or IsReverserNeutral())	SetPowerOn();
		}
		else if (!IsReverserNeutral()) 
		{
			SetPowerOff();
		}
		cd.fary = cd.fary or headlight;
		if (cd.fary) GetNamedControl("fari").SetValue(1);
		else 		 GetNamedControl("fari").SetValue(0);

		cd.vus = m_train.GetHighBeams();
		if (cd.vus) GetNamedControl("vus").SetValue(1);
		else		GetNamedControl("vus").SetValue(0);
		UpdateLightsState();
	}

	void OnHeadlights()
	{
		if (!loco) return;	
Print("OnHeadlights:"+m_train.GetHeadlightState());
		SetHeadlightData();
		if (!m_cyriLoco) return;
		if (cd.m_simpleMode)
		{
			if (m_train.GetHeadlightState())
			{
				if (m_cyriLoco.IsElectroOn()) return;
				PostMessageToVehicles("driver_on");
				PostMessageToVehicles("electro_on");		
			}
			else
			{
				if (!m_cyriLoco.IsElectroOn()) return;
				PostMessageToVehicles("electro_off");
				PostMessageToVehicles("driver_off");
			}
		}		
		else if (!cd.AKB or !cd.fary or loco.GetEngineSetting("reverser") == Train.TRACTION_NEUTRAL)
		{
			m_train.SetHeadlightState(false);
		}
	}

	void OnBell()
	{
		if (!loco) return;
		World.PlaySound(GetAsset(),"sound/shortgudok.wav",1.0f,2,40,loco,"a.cabfront");
	}

	void SetDoorAnimationState(Vehicle v, string mesh, bool state)
	{
		float pos = v.GetMeshAnimationFrame(mesh);
		if (state)
		{
			if (pos < 10) v.SetDoorAnimationState(mesh, true);
		}
		else if (pos >= 10)
		{
			v.SetDoorAnimationState(mesh, false);
		}
	}

	void DoorsOperate(bool open, bool right)
	{
		Vehicle v;
		Vehicle[] vehicles = m_train.GetVehicles();
		int i, len = vehicles.size();
		if (open) 
		{
			bool dir;
			if (right)
			{
				for (i = 0; i < len; i++)
				{
					v = vehicles[i];
					if (m_cyriLoco)	PostMessage(v, "FromCab", "Open_right", 0.0);
					else
					{
						dir = v.GetDirectionRelativeToTrain();
						if (dir) SetDoorAnimationState(v, "right-passenger-door", true);
						else	 SetDoorAnimationState(v, "left-passenger-door", true);
					}
				}
			}
			else //left
			{
				for (i = 0; i < len; i++) 
				{
					v = vehicles[i];
					if (m_cyriLoco)	PostMessage(v, "FromCab", "Open_left", 0.0);
					else
					{
						dir = v.GetDirectionRelativeToTrain();
						if (dir) SetDoorAnimationState(v, "left-passenger-door", true);
						else 	 SetDoorAnimationState(v, "right-passenger-door", true);
					}
				}
			}
		}
		else //close
		{
			for (i = 0; i < len; i++) 
			{
				v = vehicles[i];
				if (m_cyriLoco)	PostMessage(v, "FromCab", "Close", 0.0);
				else
				{
					SetDoorAnimationState(v, "left-passenger-door", false);
					SetDoorAnimationState(v, "right-passenger-door", false);
				}
			}
		}
	}
	//For Scenarios
	void PostBroarcastTrainMessage(string minor) 
	{
		m_train.PostMessage(null, "Cab", minor, 0.5);
	}

	void PushDoorsStateToOpposite()
	{
		MyCabinData ccd = GetOppositeCabinData();
		if (ccd)
		{
			ccd.doorleft_open  = cd.doorright_open;
			ccd.doorright_open = cd.doorleft_open;
		}
	}

	void CloseDoors()
	{
		//Print("CloseDoors");
		if (cd.AKB and !IsReverserNeutral() and (cd.doorleft_open or cd.doorright_open))
		{
//	Print("CloseDoors1:cd.doorleft_open="+cd.doorleft_open+",cd.doorright_open="+cd.doorright_open);
			cd.doorleft_open = cd.doorright_open = false;
			DoorsOperate(false, false);
			Sleep(3.0);
			SetLsd(true);
			PushDoorsStateToOpposite();
			PostBroarcastTrainMessage("CloseDoors");
		}
	}

	void OpenDoors(bool right) 
	{
//Print("OpenDoors:right="+right+",cd.doors_locked="+cd.doors_locked+",IsReverserNeutral()="+IsReverserNeutral());
		if (!(cd.doors_locked or IsReverserNeutral()))
		{
			if (right) 
			{				
//Print("OpenDoors:cd.doorright_open="+cd.doorright_open+",cd.left_right="+cd.left_right);
				if (!cd.doorright_open and cd.left_right)
				{
					cd.doorright_open = true;
//Print("OpenDoors::send::OpenDoorsRight");
					DoorsOperate(true, true);
					SetLsd(false);
					PushDoorsStateToOpposite();
					PostBroarcastTrainMessage("OpenDoorsRight");
				}
			}
			else //left
			{
//Print("OpenDoors:cd.doorleft_open="+cd.doorleft_open+",cd.left_right="+cd.left_right);
				if (!cd.doorleft_open and !cd.left_right) 
				{
					cd.doorleft_open = true;
//Print("OpenDoors::send::OpenDoorsLeft");
//Print("OpenDoors:PostOpenLeft");
					DoorsOperate(true, false);
					SetLsd(false);
					PushDoorsStateToOpposite();
					PostBroarcastTrainMessage("OpenDoorsLeft");
				}
			}			
		}
	}	
//====  Change state handlers  =========================================================================================
	void VusChanged()
	{
		m_train.SetHighBeams(cd.vus);
		UpdateLightsState();
	}
	
	void SvetSalonChanged()
	{
		//Print("SvetSalonChanged:m_cyriLoco="+!!m_cyriLoco+",cd.svet_salon="+cd.svet_salon+",cd.m_simpleMode="+cd.m_simpleMode);
		if (cd.m_simpleMode or !m_cyriLoco) return;
		if (cd.AKB and cd.svet_salon)
			PostMessageToVehicles("salon_on");
		else
			PostMessageToVehicles("salon_off");
	}

	void FaryChanged()
	{
		//Print("FaryChanged:m_cyriLoco="+!!m_cyriLoco+",cd.fary="+cd.fary+",cd.m_simpleMode="+cd.m_simpleMode);
		if (cd.m_simpleMode) return;
		if (m_cyriLoco) 
		{
			if (!IsLastVehicle())
			{
				if (cd.AKB and cd.fary)
					PostMessageToVehicles("fary_on");
				else
					PostMessageToVehicles("fary_off");
			}
		}
		else 
		{
			m_train.SetHeadlightState(cd.fary);
			UpdateLightsState();
		}
	}
	
	void KvtPressed()
	{
		if (m_arsStopping)	
		{
			if (throttle_lever2.GetValue() <= 0) 
			{ 
				if (m_passedRed) 
				{
					if (GetCurrentSpeed() == 0) 
					{
						m_arsStopping = m_passedRed = false;
						m_speedLimit = 100;
					}
				}
				else if (GetCurrentSpeed() < m_speedLimit)
				{
					m_arsStopping = false;
					m_speedLimit = 100;
				}
			}
		}
		else if (m_arsStart)
		{
			m_arsStart = false;
			Als_Thread();
		}
	}
	
	void ArsChanged(bool restore)
	{
		m_arsStopping = false;
		bool enabled = cd.AKB and cd.ars_sig;
		if (enabled) 
		{
			if (!(restore or cd.m_simpleMode))	ArsStartThread();
//			Als_Thread();
		}
		else 
		{
			m_arsStart = false;			
		}
	}
	
	void AlsChanged()
	{				
		if (!(cd.AKB and cd.als_sig)) InitLampsAls(false);
		else						  Als_Thread();
	}
	
	void BpsnChanged()
	{
		Check_Main_State();
//Print("BpsnChanged:"+cd.AKB+",cd.BPSN="+cd.BPSN);
		if (cd.BPSN) 
		{	
			RealisticModeThread();
			if (cd.AKB) PostMessageToVehicles("BPSN_on");
		}
		else 
		{
			PostMessageToVehicles("BPSN_off");
		}
		UpdateLightsState();
	}
	
	void MotorCompressorChanged()
	{
		Check_Main_State();
		if (cd.motor_compr) RealisticModeThread();
	}
	
	void BatteryChanged(bool restore)
	{		
//Print("BatteryChanged:"+cd.battery+",restore="+restore);				
		ArsChanged(restore);
		AlsChanged();
		BpsnChanged();
		MotorCompressorChanged();		
		UpdateSpeedIndicators();
		SetOpenDoorsLamps();
		
		if (!cd.AKB)		
		{
			InitLamps();
		}
		else 
		{
			SpeedThread();								
			if (!cd.m_simpleMode) RealisticModeThread();
		}
		Check_Main_State();		
		UpdateLightsState();				
		if (cd.AKB)	ReverserThread();
		SetLsd();
	}
	
	void SetPowerOn()
	{
//Print("SetPowerOn");
		if (!cd.AKB)
		{
			GetNamedControl("batarei").SetValue(1);
			cd.AKB = true;
			BatteryChanged(true);
		}
		if (!cd.kvc_automat)
		{
			GetNamedControl("a53").SetValue(1);
			cd.kvc_automat = true;
		}
		if (!cd.fary)
		{
			cd.fary = true;
			GetNamedControl("fari").SetValue(1);
			FaryChanged();		
		}
		if (!cd.svet_kabina)
		{
			cd.svet_kabina = true;
			GetNamedControl("osv_kabiny").SetValue(1);
		}
		if (!cd.svet_salon)
		{
			cd.svet_salon = true;
			GetNamedControl("osv_salona").SetValue(1);
			SvetSalonChanged();
		}
		if (!cd.BPSN)
		{
			cd.BPSN = true;
			GetNamedControl("bp").SetValue(1);
			BpsnChanged();
		}
		if (!cd.motor_compr)
		{
			cd.motor_compr = true;
			GetNamedControl("mk").SetValue(1);
			MotorCompressorChanged();
		}
		if (!cd.als_sig)
		{
			cd.als_sig = true;
			GetNamedControl("als").SetValue(1);
			AlsChanged();		
		}
		if (!cd.ars_sig)
		{
			cd.ars_sig = true;
			GetNamedControl("ars").SetValue(1);
			ArsChanged(cd.m_simpleMode);
		}		
		
		if (cd.m_simpleMode) {

			GetNamedControl("reverser_lever").SetValue(Train.TRACTION_FORWARD);
			loco.SetEngineSetting("reverser", Train.TRACTION_FORWARD);
			if (!cd.fary)
			{
				cd.fary = true;
				cd.vus = true;
				GetNamedControl("fari").SetValue(1);
				GetNamedControl("vus").SetValue(1);
			}			
		}		
		Check_Main_State();
	}
		
	void  SetPowerOff()
	{
	//Print("SetPowerOff");
		if (cd.kvc_automat)  
		{
			GetNamedControl("a53").SetValue(0);
			cd.kvc_automat = false;
		}
		if (cd.motor_compr) 
		{
			cd.motor_compr = false;
			GetNamedControl("mk").SetValue(0);
			MotorCompressorChanged();
		}
		if (cd.BPSN) 
		{
			cd.BPSN = false;
			GetNamedControl("bp").SetValue(0);
			BpsnChanged();
		}
		if (cd.als_sig) 
		{
			cd.als_sig = false;
			GetNamedControl("als").SetValue(0);
			AlsChanged();		
		}
		if (cd.ars_sig) 
		{
			cd.ars_sig = false;
			GetNamedControl("ars").SetValue(0);
			ArsChanged(cd.m_simpleMode);
		}
		if (cd.krishka_1) 
		{
			GetNamedControl("krishka_1").SetValue(0);
			cd.krishka_1 = false;
		}
		if (cd.krishka_2) 
		{
			GetNamedControl("krishka_2").SetValue(0);
			cd.krishka_2 = false;
		}
		m_CompressorThread = false;
		GetNamedControl("reverser_lever").SetValue(Train.TRACTION_NEUTRAL);
		loco.SetEngineSetting("reverser", Train.TRACTION_NEUTRAL);
		Check_Main_State();		
		SetOpenDoorsLamps();
		InitLamps();
	}
//===========================================================================================================		
	public void UserSetControl(CabinControl p_control, float p_value) 
	{
		if (cd.m_simpleMode) SetSimpleMode(false);		
		
		string name = p_control.GetName();
//Print("UserSetControl:" + name + ", p_value="+p_value);
		if (name == "throttle_lever2" and kv_pos == -1)  LockKB();
		else if (name == "throttle_lever2") 
		{
			PlaySound("kv.wav");
			cd.kb = p_value;
			OnThrottleLever(p_value);
		}
		else if (name == "krishka_1")
			cd.krishka_1 = (p_value == 1.0);
		else if (name == "krishka_2")
			cd.krishka_2 = (p_value == 1.0);
		else if (name == "left_right") 
		{
			PlaySound("switch.wav");
			cd.left_right = p_value;
			SetOpenDoorsLamps();
		}
		else if (name == "otkr_dver1" or name == "otkr_dver2" or name == "otkr_dver3") 
		{
			if (p_value == 1.0) PlaySound("knopka_press.wav");
		}
		else if (name == "otkr_dver1_y" or name == "otkr_dver2_y") 
		{
			if (p_value == 1.0 and ((name == "otkr_dver1_y" and cd.krishka_1) or (name == "otkr_dver2_y" and cd.krishka_2))) 
			{
				PlaySound("knopka_press.wav");
				OpenDoors(false);
			}
		}
		else if (name == "otkr_dver3_y") 
		{
			if (p_value == 1.0) 
			{
				PlaySound("knopka_press.wav");
				OpenDoors(true);
			}
		}
		else if (name == "zakr_dver") 
		{
			PlaySound("bswitch.wav");
			cd.doors_locked = !p_value;
			if (!p_value) CloseDoors();
			SetOpenDoorsLamps();			
		}
		else if (name == "zakr_dver_rezerv") 
		{
			if (p_value == 1.0) 
			{
				PlaySound("knopka_press.wav");
				CloseDoors();
			}
		}
		else if (name == "a53") 
		{
			PlaySound("switch2.wav");
			cd.kvc_automat = (p_value == 1.0);
			Check_Main_State();
		}
		else if (name == "a49") 
		{
			PlaySound("switch2.wav");
			cd.avar_svet_a49 = (p_value == 1.0);
		}
		else if (name == "batarei") 
		{
			PlaySound("bswitch.wav");
			cd.AKB = (p_value == 1.0);
			BatteryChanged(false);
		}
		else if (name == "rc_1") 
		{
			PlaySound("bswitch.wav");
			cd.rc_1 = (p_value == 1.0);
			Check_Main_State();
		}
		else if (name == "bp") 
		{
			PlaySound("switch.wav");
			cd.BPSN = (p_value == 1.0);
			BpsnChanged();
		}
		else if (name == "mk") 
		{
			PlaySound("switch.wav");
			if (p_value == 1.0) 
			{
				cd.motor_compr = true;
			}

			if (p_value == 0.0) 
			{
				cd.motor_compr = false;
				PostMessageToVehicles("MK_off");
			}
			//Check_Main_State();
			MotorCompressorChanged();
		}
		else if (name == "mot_kompr_rezerv") 
		{
			PlaySound("knopka_press.wav");
			if (p_value == 1.0) 	 PostMessageToVehicles("MK_on");
			else if (p_value == 0.0) PostMessageToVehicles("MK_off");
			Check_Main_State();
		}
		else if (name == "ars") 
		{
			PlaySound("switch.wav");
			cd.ars_sig = !!p_value;
			ArsChanged(false);
		}
		else if (name == "als") 
		{
			PlaySound("switch.wav");
			cd.als_sig = !!p_value;
			AlsChanged();
		}
		else if (name == "ars_13v") 
		{
			if (p_value) 
			{
				SetArsOch(true, false);
				SetArs0(true, false);
				SetArs4(true, false);
				SetArs6(true, false);
				SetArs7(true, false);
				SetArs8(true, false);
			}
			if (p_value == 1.0)	PlaySound("knopka_press.wav");
		}
		else if (name == "osv_kabiny") 
		{
			PlaySound("switch.wav");
			cd.svet_kabina = !!p_value;
		}
		else if (name == "osv_salona") 
		{
			PlaySound("switch.wav");
			cd.svet_salon = !!p_value;
			SvetSalonChanged();
		}
		else if (name == "kvt") 
		{
			if (p_value == 1.0) 
			{
				PlaySound("knopka_press.wav");
				KvtPressed();
			}
		}
		else if (name == "kb_dau") 
		{
			if (p_value == 1.0) 
			{
				PlaySound("knopka_press.wav");
				m_arsStopping = false;
			}
		}
		else if (name == "vus") 
		{
			PlaySound("switch.wav");
			cd.vus = (p_value > 0.5);
			VusChanged();
		}
		else if (name == "fari") 
		{
			PlaySound("switch.wav");
			cd.fary = (p_value > 0.5);
			FaryChanged();
		}
		else if (name == "horn") 
		{
			if (p_value == 1.0) 
			{
				if (cd.AKB)
					m_train.SoundHorn();
				else
					PlaySound("knopka_press.wav");					
			}
		}
		else if (name == "pusk_rezerv" or 
				 name == "signal_neisprav" or 
				 name == "zachtchita_preobr" or 
				 name == "zachtchita_preobr" or 
				 name == "vozvrat_rp" or
				 name == "ars_13v" or
				 name == "radio_13v") 
		{
			if (p_value == 1.0)
			PlaySound("knopka_press.wav");
		}
		else 
		{
			if (name == "reverser_lever") 
			{
				PlaySound("rev.wav");
			}
			else if (name == "independantbrake_lever") 
			{
				PlaySound("vz-1.wav");
			}
			else if (name == "trainbrake_lever") 
			{
				PlaySound("kran-013.wav");
				cd.trainbrake_lever = p_value;
			}			
			else 
			{
				cd.other.SetNamedTag(name, (p_value == 1.0));			
				PlaySound("switch2.wav");
			}

			inherited(p_control, p_value);
		}
	}

	void SyncOpenDoorsByCommand(bool right)
	{
		if ((!right and cd.doorleft_open) or (right and cd.doorright_open)) return;		
		if (cd.doors_locked)
		{
			cd.doors_locked = false;
			GetNamedControl("zakr_dver").SetValue(1);
		}
		
		if (!right and !cd.doorleft_open)
		{
			cd.doorleft_open = true;
			if (cd.doorleft_open) return;
			if (!cd.krishka_1)
			{
				GetNamedControl("krishka_1").SetValue(1);
				cd.krishka_1 = true;
			}
		}
		else if (right and !cd.doorright_open)
		{
			cd.doorright_open = true;
			if (cd.krishka_1) 
			{
				GetNamedControl("krishka_1").SetValue(0);
				cd.krishka_1 = false;
			}
			if (cd.krishka_2) 
			{
				GetNamedControl("krishka_2").SetValue(0);
				cd.krishka_2 = false;
			}
		}
		
		GetNamedControl("left_right").SetValue(right);
		cd.left_right = right;
		SetLsd(false);
		SetOpenDoorsLamps();
	}

	void SyncCloseDoorsByCommand()
	{
		if (!cd.doorleft_open and !cd.doorright_open) return;
		
		cd.doorright_open = cd.doorleft_open = false;
		if (!cd.doors_locked)
		{
			cd.doors_locked = true;
			GetNamedControl("zakr_dver").SetValue(0);
		}
		if (cd.krishka_1)
		{
			GetNamedControl("krishka_1").SetValue(0);
			cd.krishka_1 = false;
		}
		if (cd.krishka_2)
		{
			GetNamedControl("krishka_2").SetValue(0);
			cd.krishka_2 = false;
		}
		
		SetLsd(true);
		SetOpenDoorsLamps();
	}

	void OpenDoorsByCommand(bool right)
	{
		//Print("OpenDoorsByCommand:right="+right);

		if (!cd.AKB or loco.GetEngineSetting("reverser") == Train.TRACTION_NEUTRAL) return;
		if (cd.doors_locked)
		{
			cd.doors_locked = false;
			GetNamedControl("zakr_dver").SetValue(1);
		}
		
		if (right)
		{
			if (cd.doorright_open) return;
			if (cd.krishka_1) 
			{
				GetNamedControl("krishka_1").SetValue(0);
				cd.krishka_1 = false;
			}
			if (cd.krishka_2) 
			{
				GetNamedControl("krishka_2").SetValue(0);
				cd.krishka_2 = false;
			}
		}
		else  //left
		{
			if (cd.doorleft_open) return;
			if (!cd.krishka_1)
			{
				GetNamedControl("krishka_1").SetValue(1);
				cd.krishka_1 = true;
			}
		}
		
		GetNamedControl("left_right").SetValue(right);
		cd.left_right = right;
		OpenDoors(right);
		SetOpenDoorsLamps();
	}
	
	void CloseDoorsByCommand() 
	{
		//Print("CloseDoorsByCommand");

		if (!cd.AKB or loco.GetEngineSetting("reverser") == Train.TRACTION_NEUTRAL) return;
		if (!cd.doors_locked)
		{
			cd.doors_locked = true;
			GetNamedControl("zakr_dver").SetValue(0);
		}
		if (cd.krishka_1)
		{
			GetNamedControl("krishka_1").SetValue(0);
			cd.krishka_1 = false;
		}
		if (cd.krishka_2)
		{
			GetNamedControl("krishka_2").SetValue(0);
			cd.krishka_2 = false;
		}
		CloseDoors();
		SetOpenDoorsLamps();
	}

	void DoorsControlByPressKey(bool right)
	{
		//Print("DoorsControlByPressKey:right="+right+",cd.doorright_open="+cd.doorright_open+",cd.doorleft_open="+cd.doorleft_open);

		if ((right and cd.doorright_open) or (!right and cd.doorleft_open))
			CloseDoorsByCommand();
		else 
			OpenDoorsByCommand(right);
	}

	public void UserPressKey(string s) 
	{		
	//Print("UserPressKey="+s);
		if (cd.m_simpleMode) SetSimpleMode(false);
		if (s == "train_cabin_aws_reset") //Alt+space
		{
			PlaySound("knopka_press.wav");
			m_arsStopping = false;
		}
		else if (s == "train_cabin_throttle_up")	SetThrottle(1); //W
		else if (s == "train_cabin_throttle_0")		SetThrottle(0); //S
		else if (s == "train_cabin_throttle_down") 	SetThrottle(-1);//X		
		else if (s == "train_cabin_engine_on")		SetTrainPowerState(true);  //Alt+[
		else if (s == "train_cabin_engine_off")		SetTrainPowerState(false); //Alt+]
		else if (s == "train_cabin_hardware_0")		DoorsControlByPressKey(false); //Alt+;
		else if (s == "train_cabin_hardware_1")		DoorsControlByPressKey(true);  //Alt+'

		inherited(s);
	}
	
	//======== Event Handlers ================================================================================================================
	void OnDriverMode(Message msg) 
	{
		SetSimpleMode(msg.minor == "DCC");
	}
	
	void OnDriverModule(Message msg) 
	{
		SetSimpleMode(true);
		AddHandler(me, "DriveMode", null, "OnDriverMode");
	}
	
	void OnCabMessage(Message msg)
	{
		if (!m_cyriLoco or m_train != cast<Train>(msg.src)) return;

		if (msg.minor == "CloseDoors") 			SyncCloseDoorsByCommand();
		else if (msg.minor == "OpenDoorsLeft")	SyncOpenDoorsByCommand(/*right=*/false);
		else if (msg.minor == "OpenDoorsRight")	SyncOpenDoorsByCommand(/*right=*/true);
	}
		
	void OnMessageFromTrain(Message msg) 
	{
//Print("OnMessageFromTrain:"+msg.major+","+msg.minor);
		if (loco != m_train.GetFrontmostLocomotive()) return;		
		string cmd = msg.minor;
		if (cmd == "NotifyHeadlights") 		  OnHeadlights();
		else if (cmd == "NotifyBell")  		  OnBell();
		else if (cmd == "StartedMoving") 	  DetectAutopilotThread();
		else if (cmd == "BrakeLightChanged")  SetBrakeLight(GetThrottlePosition());
		else if (cmd == "HorLiftDoorsOpened") m_HorLiftDoorsOpened = true;
		else if (cmd == "HorLiftDoorsClosed") m_HorLiftDoorsOpened = false;
	}
	//========================================================================================================================================
	public void Init() 
	{
		inherited();
		myasset = GetAsset();
		textures = GetAsset().FindAsset("letters");
		throttle_lever2 = GetNamedControl("throttle_lever2");

		AddHandler(me, "DriverModule", "DCC-Panel-Created", "OnDriverModule");
	}
};