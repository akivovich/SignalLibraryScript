//!!! Крышки, реверсер kryshka-l, kryshka-lr

//Объект кабины создаётся заново каждый раз, когда камера фокусируется на локомотиве.
//Объект loco передаётся кабине при вызве метода Attach - до вызова этого метода он будет null.
//CabinData - данные кабины, которые могут хранится в объекте локомотива.
//CabinData позволяют восстанавливать состояние кабины при смене фокуса на другой локомотив с последующим возвратом к ранее используемому.
//Для проверки изменения состояния кабины можно использовать метод Update, который вызывается из базового объекта 5-6 раз в секунду.

//Broadcast сообщения:
//"TrainDoors" - управление пассажирскими дверьми состава из кабины
//	"LeftOpened"  - двери слева открыты
//	"RightOpened" - двери справа открыты
//	"Closed" 	  - двери закрыты
//"DriverMode", "Realistic" - реалистичный режим вождения поезда

include "defaultlocomotivecabin.gs"
include "interface.gs"
include "CyriScriptSecondary.gs"

class CyriCabinData isclass CabinData
{
	public float kb;				//положение контроллера
	public int   kvPos;				//активная позиция контроллера (-3..3) — единый источник истины
	public float brakeLevel;		//текущий уровень торможения (0.0..1.0) — единый для крана и ползунков HUD
	public float trainBrake = 2.0;	//положение крана 013 (позиция 5 — служебное I; в train-auto-brake передаётся с масштабом 4/7)
	public bool AKB; 				//тумблер "батареи"
	public bool AKB_c;				//синхронизированное состояние "батареи"	
	public bool rc1 = true;			//тумблер "РЦ-1"
	public bool cabinlight; 		//тумблер "освещение кабины"
	public bool pultlight;  		//тумблер "освещение пульта"
	public bool als;				//тумблер "АЛС"
	public bool als_c;				//синхронизированное состояние "АЛС"
	public bool ars;				//тумблер "АРС"
	public bool ars_c;				//синхронизированное состояние "АРС"
	public bool blk_doors = true;	//тумблер "БЛОКИРОВКА ДВЕРЕЙ", true - заблокированы
	public bool ts_lr_doors;		//тумблер "ПРАВЫЕ/ЛЕВЫЕ двери", true - правые
	public bool doors_left_opened;	//двери слева открыты
	public bool doors_right_opened;	//двери справа открыты
	public bool kryshka_l;			//снята защитная крышка с левой кнопки открытия дверей слева 
	public bool kryshka_lr;			//снята защитная крышка с правой кнопки открытия дверей слева
	public bool kryshka_r;			//снята защитная крышка с кнопки открытия дверей справа
	public bool bpsn;				//тумблер "Блок питания собственных нужд"
	public bool bpsn_c;				//синхронизированное состояние BPSN
	public bool mot_comp;			//тумблер "Мотор компрессора"
	public bool mot_comp_c;			//синхронизированное состояние "Мотор компрессора"
	public bool compressor;			//работает компрессор
	public bool fary;				//тумблер "Фары"
	public bool fary_sent;          //отправленное значение (кеш)
	public bool vus;				//тумблер "ВУС" (вкл усиленный свет)
	public bool salon;				//тумблер "Освещение салона"
	public bool salon_sent;         //отправленное значение (кеш)
	public bool salon_c;			//синхронизированное состояние "Освещение салона"
	public bool radio;				//тумблер "Автоинформатор/Радио"
	public int  generation;         //номер текущего объекта кабины (для остановки потоков старых объектов)
	public int  selfDoorMsgCount;   //счётчик собственных сообщений Cab от DoorsControl
};

class CyriNomerCab isclass DefaultLocomotiveCabin
{
	define int ALS_0  = 0;
	define int ALS_OC = 1;
	define int ALS_AO = 2;
	define int ALS_40 = 4;
	define int ALS_60 = 6;
	define int ALS_70 = 7;
	define int ALS_80 = 8;
	//m_textures constants
	define int  NUMBER_SPEED_OFF   = 6;
	define int  NUMBER_SPEED_START = 7;
	define int	NUMBER_GREEN_OFF   = 27;
	define int	NUMBER_GREEN_ON    = 28;
	define int	NUMBER_ORANGE_OFF  = 29;
	define int	NUMBER_ORANGE_ON   = 30;
	define int	NUMBER_RED_OFF     = 31;
	define int	NUMBER_RED_ON      = 32;
	define int	NUMBER_PULT_OFF    = 33;
	define int	NUMBER_PULT_ON     = 34;
	define int	NUMBER_PULT_W      = 35;
	//kontroller
	define float KB_X3  = 3.0;
	define float KB_X2  = 2.04;
	define float KB_X1  = 1.08;
	define float KB_0   = 0.0;
	define float KB_T1  = -1.08;
	define float KB_T1a = -2.04;
	define float KB_T2  = -3.0;
		
	//e constants
	define float ACCEL1 = -0.3;
	define float MAX_ACCEL = -1.1;
	define int   PULSE_ADD = 4;
	define int   PULSE1 = 26;
	define int   TRACTION = 34000;

	Train m_train;
	CyriScriptSecondary m_cyriLoco;
	CyriCabinData m_cd;
	Asset m_textures;
	CabinControl m_throttle;
	Signal m_nextSignal;
			
	float m_throttleEngineValue;		
	//bool m_vz1Locked;	
	bool m_lsd, m_rk, m_rp, m_lsn, m_lkvc, m_ln, m_lkvd, m_lvd, m_lkt, m_lst;	
	bool m_lampArs, m_lampLeftDoors, m_lampRightDoors, m_lampLkvp, m_lampLzp, m_lampPt;	
	int  m_generation = 0;
	bool m_ALSG, m_simpleModeThread, 
		 m_controlThread, 
		 m_compressorThread, 
		 m_brakeSounderThread,
		 m_simpleMode, m_workMode;
	bool m_arsStart, m_arsStopping;
	bool m_passedRed;
	int  m_speedLimit;
	int  m_lsdSeq;
	bool m_throttleLampsBusy;
	bool m_HorLiftDoorsOpened;
	bool m_alsThread_LocoChanged, m_isFrontmost;
	bool m_arsOch, m_ars0, m_ars4, m_ars6, m_ars7, m_ars8, m_rs;
	bool m_arsOchChanged, m_ars0Changed, m_ars4Changed, m_ars6Changed, m_ars7Changed, m_ars8Changed, m_rsChanged;

// functions
	void SetSimpleMode(bool value);
	void SetPowerOn();
	void SetPowerOff(bool all);
	void BatteryChanged(bool restore);
	void ArsChanged(bool restore);
	void AlsChanged();
	void FaryChanged();
	void BpsnChanged();
	void MotCompChanged();
	void SalonChanged();
	void SyncDoorsState();
	Train SyncTrain();

	thread void ArsStopThread();

	void Print(string info)
	{
		Interface.Print("CyriCab::"+loco.GetName()+":"+info);
	}
	
    bool IsOwner()
    {
        return m_cd and m_cd.generation == m_generation;
    }	

	void PlaySound(string sound)
	{
		World.PlaySound(GetAsset(),"sound/"+sound,1.0f,2,10,loco,"a.cabfront");
	}
	
	//For Scenarios
	void PostBroadcastTrainMessage(string minor) 
	{
		if (!SyncTrain()) return;
		Print("PostBroadcastTrainMessage::"+minor);
		m_train.PostMessage(null, "Cab", minor, 0.2);
	}

	bool IsLastVehicle()
	{
		Train train = SyncTrain();
		if (!train) return false;
		Vehicle[] vehicles = train.GetVehicles();
		if (vehicles.size() == 0) return false;
		return (loco == vehicles[vehicles.size()-1]);
	}
	
	void CloseVehiclePassengerDoors(Vehicle vehicle, string p_meshName) 
	{
		float pos = vehicle.GetMeshAnimationFrame(p_meshName);
		if (pos < 10) return; //already closed
		vehicle.SetMeshAnimationFrame(p_meshName, 60.0); //resolve delay 1 sec on back door animation
		vehicle.SetDoorAnimationState(p_meshName, false);
	}

	void VehicleDoorsOperate(Vehicle v, bool open, bool right)
	{
		Print("VehicleDoorsOperate:open="+open+",right="+right);
		if (!open)
		{
			PostMessage(v, "FromCab", "Close", 0.0);
		}
		else
		{
			if (right) 	PostMessage(v, "FromCab", "Open_right", 0.0);
			else 		PostMessage(v, "FromCab", "Open_left",  0.0);
		}
	}
	
	void TrainDoorsOperate(bool open, bool right)
	{
		Print("TrainDoorsOperate:open="+open+",right="+right);
		if (!SyncTrain()) return;
		Vehicle[] vehicles = m_train.GetVehicles();
		int i, len = vehicles.size();
		for (i = 0; i < len; i++) 
		{
			VehicleDoorsOperate(vehicles[i], open, right);
		}
	}
	
	void PostMessageToVehicles(string cmd)
	{		
		//Print("PostMessageToVehicles:cmd="+cmd);
		if (cmd == "MK_on" or cmd == "MK_off" or cmd == "mode_request") 
		{
			loco.PostMessage(loco, "FromCab", cmd, 0);
		}
		else
		{		
			if (!SyncTrain()) return;
			Vehicle v;
			Vehicle[] vehicles = m_train.GetVehicles();
			int i, len = vehicles.size();
			bool fary_on  = (cmd == "fary_on" or cmd == "fary_rev"),
				 fary_off = (cmd == "fary_off");
			if (fary_on or fary_off)
			{
				loco.PostMessage(vehicles[0], "FromCab", cmd, 0);
				if (len > 1) loco.PostMessage(vehicles[len-1], "FromCab", cmd, 0);
			}
			else
			{
				bool salon_on  = cmd == "salon_on",
					 salon_off = cmd == "salon_off";
				if (salon_on or salon_off)
				{
					if ((salon_on and m_cd.salon_sent) or (salon_off and !m_cd.salon_sent)) return;
					m_cd.salon_sent = salon_on;
				}					
				
				for (i = 0; i < len; i++) loco.PostMessage(vehicles[i], "FromCab", cmd, 0);
			}
		}
	}
	
	CyriCabinData GetOppositeCabinData()
	{
		Locomotive curLoco;
		if (m_isFrontmost) curLoco = loco;
		else
		{
			Train train = SyncTrain();
			if (!train) return null;
			curLoco = train.GetFrontmostLocomotive();
		}
		if (!curLoco) return null;
		return cast<CyriCabinData>(curLoco.GetCabinData());
	}

	void SetWorkMode()
	{
		m_workMode = !m_simpleMode and !m_arsStart and m_cd.AKB_c and m_cd.bpsn_c;
	}
	
//===================================================================================================================
	void  SetEngineSetting(string setting, float value, string from)
	{
	//Print("SetEngineSetting:setting="+setting+",value="+value+",from="+from);	
		loco.SetEngineSetting(setting, value);
		//if (setting == "throttle")
		//	m_throttleEngineValue = value;
	}
	
	void SetThrottleEngingSettings(float value)
	{
//Print("SetThrottleEngingSettings:"+value);	
		if (!m_workMode or m_arsStart or m_arsStopping) value = 0;
		loco.SetEngineSetting("throttle", value);
		m_throttleEngineValue = value;
	}
//===================================================================================================================
	bool IsReverserNeutral() 
	{
		return loco.GetEngineSetting("reverser") == Train.TRACTION_NEUTRAL;
	}

	// speed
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
	
	void UpdateSpeedIndicators(bool turn_off)
	{
	//Print("UpdateSpeedIndicators:"+turn_off);
		if (turn_off)
		{
			SetFXTextureReplacement("k_speed01", m_textures, NUMBER_SPEED_OFF);
			SetFXTextureReplacement("k_speed02", m_textures, NUMBER_SPEED_OFF);
		}
		else
		{
			int textureNumber;
			int speed = GetCurrentSpeed();
			textureNumber = speed % 10 + NUMBER_SPEED_START;
			SetFXTextureReplacement("k_speed02", m_textures, textureNumber);
			textureNumber = speed / 10 + NUMBER_SPEED_START;
			SetFXTextureReplacement("k_speed01", m_textures, textureNumber);
		}
	}
	
	// m_throttle
	int GetThrottlePosition()
	{
		int position;
		float value = m_throttle.GetValue();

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
	
	float CalcBrakeLevelFromLever(float leverVal)
	{
		if (leverVal <= 2.6) return 0.0;  // позиции 1 и 2 — отпуск / поездное
		if (leverVal < 3.8)  return 0.25; // позиции 3 и 4 — перекрыша
		if (leverVal < 4.7)  return 0.45; // позиция 5 — служебное I
		if (leverVal < 6.2)  return 0.75; // позиция 6 — служебное II
		return 1.0;                       // позиция 7 — экстренное
	}

	float CalcLeverFromBrakeLevel(float level)
	{
		if (level <= 0.05) return 2.0;
		if (level <= 0.30) return 3.2;
		if (level <= 0.55) return 4.06;
		if (level <= 0.85) return 5.4;
		return 7.0;
	}

	void SetKvPos(int pos)
	{
		if (!m_cd) return;
		if (pos > 3) pos = 3;
		if (pos < -3) pos = -3;
		m_cd.kvPos = pos;
		m_cd.kb = (float)pos;
		if (m_throttle and Math.Fabs(m_throttle.GetValue() - m_cd.kb) > 0.1)
			m_throttle.SetValue(m_cd.kb);
	}

	void SetBrakeLevel(float level, bool updateLever)
	{
		if (!m_cd) return;
		if (level < 0.0) level = 0.0;
		if (level > 1.0) level = 1.0;
		m_cd.brakeLevel = level;
		if (updateLever)
		{
			m_cd.trainBrake = CalcLeverFromBrakeLevel(level);
			CabinControl tbCtrl = GetNamedControl("trainbrake_lever");
			if (tbCtrl and Math.Fabs(tbCtrl.GetValue() - m_cd.trainBrake) > 0.05)
				tbCtrl.SetValue(m_cd.trainBrake);
		}
		SetEngineSetting("train-auto-brake", level * 4.0, "sync");
		SetEngineSetting("dynamic-brake", level * 8.0, "sync");
		SetEngineSetting("loco-auto-brake", level * 100.0, "sync");
	}

	void ResetBrakesOnZero()
	{
		if (!m_cd) return;
		if (m_cd.brakeLevel <= 0.001 and loco.GetEngineSetting("loco-auto-brake") <= 0.5)
			return;
		SetBrakeLevel(0.0, true);
	}

	bool IsAlsWorks()
	{
		return (m_cd and m_cd.AKB_c and m_cd.als_c);
	}
	
	void SetArsTextures() 
	{
		if (m_arsOchChanged)
		{
			//Print("SetArsOch:"+m_arsOch);
			m_arsOchChanged = false;
			if (m_arsOch) SetFXTextureReplacement("k_ars_och", m_textures, NUMBER_RED_ON);
			else		  SetFXTextureReplacement("k_ars_och", m_textures, NUMBER_RED_OFF);
		} 
		if (m_ars0Changed)
		{
			//Print("SetArs0:"+m_ars0);
			m_ars0Changed = false;
			if (m_ars0) SetFXTextureReplacement("k_ars_00", m_textures, NUMBER_RED_ON);
			else		SetFXTextureReplacement("k_ars_00", m_textures, NUMBER_RED_OFF);
		} 
		if (m_ars4Changed)
		{
			//Print("SetArs4:"+m_ars4);
			m_ars4Changed = false;
			if (m_ars4) SetFXTextureReplacement("k_ars_40", m_textures, NUMBER_ORANGE_ON);
			else		SetFXTextureReplacement("k_ars_40", m_textures, NUMBER_ORANGE_OFF);
		} 
		if (m_ars6Changed)
		{
			//Print("SetArs6:"+m_ars6);
			m_ars6Changed = false;
			if (m_ars6) SetFXTextureReplacement("k_ars_60", m_textures, NUMBER_GREEN_ON);
			else		SetFXTextureReplacement("k_ars_60", m_textures, NUMBER_GREEN_OFF);
		} 
		if (m_ars7Changed)
		{
			//Print("SetArs7:"+m_ars7);
			m_ars7Changed = false;
			if (m_ars7) SetFXTextureReplacement("k_ars_70", m_textures, NUMBER_GREEN_ON);
			else		SetFXTextureReplacement("k_ars_70", m_textures, NUMBER_GREEN_OFF);
		} 
		if (m_ars8Changed)
		{
			//Print("SetArs8:"+m_ars8);
			m_ars8Changed = false;
			if (m_ars8) SetFXTextureReplacement("k_ars_80", m_textures, NUMBER_GREEN_ON);
			else		SetFXTextureReplacement("k_ars_80", m_textures, NUMBER_GREEN_OFF);
		}
		if (m_rsChanged)
		{
			//Print("SetRS:"+m_rs);
			m_rsChanged= false;
			if (m_rs)
				SetFXTextureReplacement("k_rs", m_textures, NUMBER_GREEN_ON);
			else
				SetFXTextureReplacement("k_rs", m_textures, NUMBER_GREEN_OFF);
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
        //Print("SetLsd:state=" + state + ",m_lsd=" + m_lsd);
        if (m_lsd == state)
        {
            return;
        }

        m_lsd = state;
        m_lsdSeq = m_lsdSeq + 1;
        int seq = m_lsdSeq;

        if (state)
        {
            Sleep(3);
            if (seq != m_lsdSeq) return; // за время ожидания пришёл более новый запрос
            SetFXTextureReplacement("k_lsd1", m_textures, NUMBER_GREEN_ON);
            SetFXTextureReplacement("k_lsd2", m_textures, NUMBER_GREEN_ON);
        }
        else
        {
            Sleep(0.7);
            if (seq != m_lsdSeq) return;
            SetFXTextureReplacement("k_lsd1", m_textures, NUMBER_GREEN_OFF);
            SetFXTextureReplacement("k_lsd2", m_textures, NUMBER_GREEN_OFF);
        }
    }
	// *
	// m_rk
	void SetRk(bool state)
	{
		if (m_rk != state)
		{
			if (state and m_cd.AKB_c)
				SetFXTextureReplacement("k_rk", m_textures, NUMBER_ORANGE_ON);
			else
				SetFXTextureReplacement("k_rk", m_textures, NUMBER_ORANGE_OFF);
			m_rk = state;
		}
	}
	// m_rp
	void SetRp(bool state)
	{
		if (m_rp != state)
		{
			if (state and m_cd.AKB_c)
				SetFXTextureReplacement("k_rp", m_textures, NUMBER_RED_ON);
			else
				SetFXTextureReplacement("k_rp", m_textures, NUMBER_RED_OFF);
			m_rp = state;
		}
	}
	// *
	// ЛСН горит при сборе схемы вместе с РП. А также когда на каком-то одном вагоне не собирается схема не по причине сработки РП.
	// m_lsn
	void SetLsn(bool state)
	{
		if (m_lsn != state)
		{
			if (state and m_cd.AKB_c)
				SetFXTextureReplacement("k_lsn", m_textures, NUMBER_RED_ON);
			else
				SetFXTextureReplacement("k_lsn", m_textures, NUMBER_RED_OFF);
			m_lsn = state;
		}
	}	
	// ЛКВЦ — Лампа Контроля Вспомогательных Цепей. Красная, горит, когда на каком-то из вагонов отключен контакт вспом.цепей (КВЦ).
	// m_lkvc
	void SetLkvc(bool state)
	{
		if (m_lkvc != state)
		{
			if (state and m_cd.AKB_c)
				SetFXTextureReplacement("k_lkvc", m_textures, NUMBER_RED_ON);
			else
				SetFXTextureReplacement("k_lkvc", m_textures, NUMBER_RED_OFF);
			m_lkvc = state;
		}
	}
	// ЛН — лампа направления. Горит, когда поезд получил особую кодовую частоту — признак направления. При горящей ЛН скорость ограничивается только АРС. При погашенной половинится — при разрешающей частоте «80» будет давать ехать 40. И так далее. Используется далеко не везде.
	// m_ln
	void SetLn(bool state)
	{
		if (m_ln != state)
		{
			if (state and m_cd.AKB_c)
				SetFXTextureReplacement("k_ln", m_textures, NUMBER_GREEN_ON);
			else
				SetFXTextureReplacement("k_ln", m_textures, NUMBER_GREEN_OFF);
			m_ln = state;
		}
	}	
	// ЛКВД — Лампа Контроля Выключения Двигателей. Горит, когда АРС запрещает тяговый режим.
	// Если в процессе торможения машинистом было допущено превышение, то лампа ЛКВД останется гореть до того, пока схема не будет пересобрана. При горящей ЛКВД при торможении до полной остановки (машинистом или АРС) в конце торможения сработаюи ВЗ-2.
	// m_lkvd
	void SetLkvd(bool state)
	{
		if (m_lkvd != state)
		{
			if (state and m_cd.AKB_c)
				SetFXTextureReplacement("k_lkvd", m_textures, NUMBER_RED_ON);
			else
				SetFXTextureReplacement("k_lkvd", m_textures, NUMBER_RED_OFF);
			m_lkvd = state;
		}
	}
	// *
	// ЛВД — лампа включения двигателей. Горит, когда есть питание на 1 поездном проводе. Т.е. при постановке КВ в ход.
	// m_lvd
	void SetLvd(bool state)
	{
		if (m_lvd != state)
		{
			if (state and m_cd.AKB_c)
				SetFXTextureReplacement("k_lvd", m_textures, NUMBER_GREEN_ON);
			else
				SetFXTextureReplacement("k_lvd", m_textures, NUMBER_GREEN_OFF);
			m_lvd = state;
		}
	}
	// *
	// ЛКТ — лампа контроля тормоза. Сигнализирует об эффективности торможения на всём составе
	// Сработка АРС или противоскатывания
	// m_lkt
	void SetLkt(bool state)
	{
		if (m_lkt != state)
		{
			if (state and m_cd.AKB_c)
				SetFXTextureReplacement("k_lkt", m_textures, NUMBER_GREEN_ON);
			else
				SetFXTextureReplacement("k_lkt", m_textures, NUMBER_GREEN_OFF);
			m_lkt = state;
		}
	}
	// *
	// ЛСТ — лампа сигнализации тормоза. Горит при напряжении на 6-м поездном проводе. Т.е. при собранной схеме на тормоз.
	// m_lst
	void SetLst(bool state)
	{
		if (m_lst != state)
		{
			if (state and m_cd.AKB_c)
				SetFXTextureReplacement("k_lst", m_textures, NUMBER_GREEN_ON);
			else
				SetFXTextureReplacement("k_lst", m_textures, NUMBER_GREEN_OFF);
			m_lst = state;
		}
	}
	// control lamps on pult	
	// ars
	void SetLampArs(bool state)
	{
		if (m_lampArs != state)
		{
			if (state and m_cd.AKB_c)
				SetFXTextureReplacement("k_control_ars", m_textures, NUMBER_PULT_ON);
			else
				SetFXTextureReplacement("k_control_ars", m_textures, NUMBER_PULT_OFF);
			m_lampArs = state;
		}
	}	
	// left doors
	void SetLampLeftDoors(bool state)
	{
		if (m_lampLeftDoors != state)
		{
			if (state and m_cd.AKB_c)
				SetFXTextureReplacement("k_control_ldoors", m_textures, NUMBER_PULT_W);
			else
				SetFXTextureReplacement("k_control_ldoors", m_textures, NUMBER_PULT_OFF);
			m_lampLeftDoors = state;
		}
	}
	// right doors
	void SetLampRightDoors(bool state)
	{
		if (m_lampRightDoors != state)
		{
			if (state and m_cd.AKB_c)
				SetFXTextureReplacement("k_control_rdoors", m_textures, NUMBER_PULT_W);
			else
				SetFXTextureReplacement("k_control_rdoors", m_textures, NUMBER_PULT_OFF);
			m_lampRightDoors = state;
		}
	}
	// lkvp
	void SetLampLkvp(bool state)
	{
		if (m_lampLkvp != state)
		{
			if (state and m_cd.AKB_c)
				SetFXTextureReplacement("k_control_lkvp", m_textures, NUMBER_PULT_ON);
			else
				SetFXTextureReplacement("k_control_lkvp", m_textures, NUMBER_PULT_OFF);
			m_lampLkvp = state;
		}
	}
	// lzp
	void SetLampLzp(bool state)
	{
		if (m_lampLzp != state)
		{
			if (state and m_cd.AKB_c)
				SetFXTextureReplacement("k_control_lzp", m_textures, NUMBER_PULT_ON);
			else
				SetFXTextureReplacement("k_control_lzp", m_textures, NUMBER_PULT_OFF);
			m_lampLzp = state;
		}
	}
	// pt
	void SetLampPt(bool state)
	{
		if (m_lampPt != state)
		{
			if (state and m_cd.AKB_c)
				SetFXTextureReplacement("k_control_pt", m_textures, NUMBER_PULT_ON);
			else
				SetFXTextureReplacement("k_control_pt", m_textures, NUMBER_PULT_OFF);
			m_lampPt = state;
		}
	}
	
	void SetLsdState()
	{
		SetLsd(m_cd and m_cd.AKB_c and !(m_cd.doors_left_opened or m_cd.doors_right_opened) and !IsReverserNeutral());
	}
	
// lamps
	void SetDoorsLamps()
	{
		//if (m_cd)	Print("SetDoorsLamps:isReverserNeutral="+IsReverserNeutral()+",m_cd.AKB_c="+m_cd.AKB_c+",m_cd.blk_doors="+m_cd.blk_doors+",m_cd.ts_lr_doors="+m_cd.ts_lr_doors);
		if (m_cd and m_cd.AKB_c and !m_cd.blk_doors and !IsReverserNeutral())
		{
			SetLampLeftDoors(!m_cd.ts_lr_doors);
			SetLampRightDoors(m_cd.ts_lr_doors);
		}
		else
		{
			SetLampLeftDoors(false);
			SetLampRightDoors(false);
		}
	}
	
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
		SetLkvc(false);		
		SetLn(false);
		SetLkvd(false);
		SetLvd(false);
		SetLkt(false);
		SetLst(false);
		SetLampArs(false);
		SetLampLkvp(false);
		SetLampLzp(false);
		SetLampPt(false);
		SetDoorsLamps();
	}
	
	void InitSpeedControls()
	{
		UpdateSpeedIndicators(false);				
	}
	
	void SetAls(int alsCode, int alsCode_next, bool autoblocking)
	{
		if (!IsAlsWorks()) return;

		int als = alsCode;
		if (als < 0) als = alsCode_next;

		bool als_0    = als == ALS_0 or als == ALS_AO,
			alsNext_0 = alsCode_next == ALS_0 or alsCode_next == ALS_AO,
			ocWith0   = (als == ALS_OC and alsNext_0) or (als_0 and alsCode_next == ALS_OC),
			showDop   = !autoblocking and alsCode_next < als and !ocWith0,
			rs        = autoblocking and alsCode_next >= als and !ocWith0;
		
		SetArsOch(als == ALS_OC or (showDop and alsCode_next == ALS_OC), false);
		SetArs0(als_0 or (showDop and alsNext_0), false);
		SetArs4(als == ALS_40 or (showDop and alsCode_next == ALS_40), false);
		SetArs6(als == ALS_60 or (showDop and alsCode_next == ALS_60), false);
		SetArs7(als == ALS_70 or (showDop and alsCode_next == ALS_70), false);
		SetArs8(als == ALS_80, false);
		SetRs(rs, false);
	}

	void Ars()
	{
		// АРС не работает без батареи, при выключенном тумблере АРС или при выключенном РЦ-1
        if (!m_cd or !m_cd.AKB_c or !m_cd.ars_c or !m_cd.rc1)
        {
            return;
        }
		if (!m_arsStopping and (m_passedRed or GetCurrentSpeed() > m_speedLimit))
		{
	//Print("Ars:"+GetCurrentSpeed()+",m_speedLimit="+m_speedLimit);	
			ArsStopThread();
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
				SetLn(false);
				SetLkt(true);
				break;
			case -2:
				SetRk(true);
				SetLst(false);
				SetLvd(false);
				SetLn(false);
				SetLkt(true);
				break;
			case -1:
				SetRk(false);
				SetLst(false);
				SetLvd(false);
				SetLn(false);
				SetLkt(true);
				break;
			case 0:
				SetRk(false);
				SetLvd(false);
				SetLst(false);
				SetLn(false);
				SetLkt(false);
				break;
			case 1:
				SetRk(false);
				SetLvd(true);
				SetLn(false);
				SetLst(false);
				break;
			case 2:
				SetRk(true);
				SetLvd(true);
				SetLn(false);
				SetLst(false);
				break;
			case 3:
				SetRk(true);
				SetLvd(true);
				SetLn(false);
				SetLst(false);
				break;
			default:
				break;
		}
	}
	
// threads
    thread void SetLampsOnThrottleDown()
    {
        if (m_throttleLampsBusy) return;
        m_throttleLampsBusy = true;

        SetLsn(true);
        Sleep(0.1);
        SetRp(true);
        Sleep(0.5);
        SetRp(false);
        Sleep(0.3);
        SetLsn(false);

        m_throttleLampsBusy = false;
    }

    thread void SetLampsOnThrottleUp()
    {
        if (m_throttleLampsBusy) return;
        m_throttleLampsBusy = true;

        SetLsn(true);
        Sleep(0.1);
        SetRp(true);
        Sleep(0.3);
        SetRp(false);
        Sleep(0.2);
        SetLsn(false);

        m_throttleLampsBusy = false;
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

        while (IsOwner())
        {
            Sleep(1);
			if (!SyncTrain()) continue;
            spd = Math.Fabs(loco.GetVelocity());
            if (spd > 1) tcorr = tcorr + spd;

            if (Math.Rand(0, 100) < 30) cls = Math.Rand(0, 3);

            if (m_train.GetAutopilotMode() == Train.CONTROL_AUTOPILOT) return;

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

	define int MaxCount = 6;
	thread void ArsStopThread()
	{
		if (m_arsStopping) return;		
		m_arsStopping = true;
		SetLkvd(true);
		PlaySound("ars.wav");
        SetThrottleEngingSettings(0);
        SetEngineSetting("dynamic-brake", 2, "100");
		Sleep(1);
		if (m_passedRed or GetCurrentSpeed() > m_speedLimit)
        {
			SetEngineSetting("dynamic-brake",2, "100");
			SetEngineSetting("loco-auto-brake",100, "100");
			while (m_arsStopping)
			{
				PlaySound("ars.wav");
				Sleep(0.7);
				if (m_simpleMode) 
				{
					if (m_passedRed)
					{
						if (GetCurrentSpeed() == 0)
						{
							break;
						}
					}
					else if (GetCurrentSpeed() <= m_speedLimit)
					{
						break;
					}
				}
			}
		}
		PlaySound("ars_end.wav");
		SetLkvd(false);
		SetEngineSetting("dynamic-brake",0, "101");
		SetEngineSetting("loco-auto-brake",0, "101");
		m_arsStopping = m_passedRed = false;
		m_speedLimit = 1000;
	}

	thread void SimpleModeThread()
	{
		if (m_simpleModeThread) return;
		m_simpleModeThread = true;
		while (m_simpleMode and !m_cd) Sleep(1);		
		float speed = 0, prev_speed = -1000, delta;
		int throttleValue = 0, newValue = 0, count = 0;
		CabinControl reverser = GetNamedControl("reverser_lever");
		while (m_simpleMode and IsOwner())
		{
			speed = loco.GetVelocity();
			if (prev_speed > -1000)
			{
				if (speed == 0)
				{
					if (!m_cd.kb)
					{
						Sleep(1);
						if (!m_simpleMode or !IsOwner()) break;
						SetLampsByThrottlePos(0);
						m_throttle.SetValue(0);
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
								m_throttle.SetValue(throttleValue);
								SetLampsByThrottlePos(throttleValue);
								m_cd.kb = 0;							
							}
						}
					}
					else if (delta < 0)
					{
						if (throttleValue >= 0) count = MaxCount - 1;
						if (delta < -3.0) 		newValue = -3;
						else if (delta < -1.5)  newValue = Math.Min(newValue, -2);
						else 					newValue = Math.Min(newValue, -1);
						if (++count == MaxCount)
						{
							count = 0;
							if (newValue < throttleValue)
							{
								if (throttleValue >= 0) SetLampsOnThrottleDown();
								throttleValue = newValue;
								SetLampsByThrottlePos(throttleValue);
								m_throttle.SetValue(throttleValue);
								m_cd.kb = 0;							
							}
						}
					}
					else
					{
						if (throttleValue != 0 and ++count == MaxCount)
						{
							SetLampsByThrottlePos(0);
							throttleValue = count = 0;
							m_throttle.SetValue(0);							
						}						
					}										
				}
			}			
			prev_speed = speed;			
			Sleep(0.5);
		}
		m_simpleModeThread = false;
	}
	
    thread void CompressorThread()
    {
        if (m_compressorThread or m_simpleMode or !m_cd or !m_cd.AKB_c or !m_cd.mot_comp)
        {
            return;
        }

        m_compressorThread = true;
        bool compressor = m_cd.compressor;
        int  i, minutes;

        while (IsOwner() and !m_simpleMode and m_cd.AKB_c and m_cd.mot_comp)
        {
            i = 0;
            if (compressor)
            {
                minutes = Math.Rand(1, 3);
            }
            else
            {
                minutes = Math.Rand(15, 31);
            }

            while (IsOwner() and i++ < minutes and !m_simpleMode and m_cd.AKB_c and m_cd.mot_comp and compressor == m_cd.compressor)
            {
                Sleep(60);
            }

            if (IsOwner() and !m_simpleMode and m_cd.AKB_c and m_cd.mot_comp and compressor == m_cd.compressor)
            {
                if (compressor)
                {
                    m_cd.compressor = false;
                    PostMessageToVehicles("MK_off");
                }
                else
                {
                    m_cd.compressor = true;
                    PostMessageToVehicles("MK_on");
                }
            }
            compressor = m_cd.compressor;
        }

        m_compressorThread = false;
    }

	bool m_ReverserThread;
	thread void ReverserThread() 
	{
		if (m_ReverserThread) return;
		m_ReverserThread = true;
		int revState = loco.GetEngineSetting("reverser"),
			revStateNew;
		while (IsOwner() and SyncTrain() and loco == m_train.GetFrontmostLocomotive())
		{
			revStateNew = loco.GetEngineSetting("reverser");
			if (revStateNew != revState) 
			{
				if (m_cd.AKB_c) PlaySound("revers_1.wav");
				else			PlaySound("tumbler02.wav");
				revState = revStateNew;				
				if (m_cd.AKB_c and revState != Train.TRACTION_NEUTRAL) 
				{
					PlaySound("revers_1.wav");
					Sleep(0.3);
					SetLsd(!(m_cd.doors_left_opened or m_cd.doors_right_opened));
				}
				else 
				{
					
					Sleep(0.3);
					SetLsd(false);
				}
				SetDoorsLamps();
				SetLn(m_cd.AKB_c and revState == Train.TRACTION_FORWARD);
				FaryChanged();
			}
			Sleep(0.5);
		}
		m_ReverserThread = false;
	}
	
	thread void DetectAutopilotThread()
	{
		if (SyncTrain() and m_train.GetTrainVelocity() and m_train.GetAutopilotMode() != Train.CONTROL_MANUAL)
		{
			SetSimpleMode(true);
			if (loco == m_train.GetFrontmostLocomotive()) 
				SetPowerOn();
			else									  
				SetPowerOff(false);			
		}
	}

    thread void BrakeSounderThread()
    {
        if (m_brakeSounderThread)
        {
            return;
        }
        m_brakeSounderThread = true;

        float old_vz1st = loco.GetEngineSetting("loco-auto-brake"); // без ложного звука при старте
        float new_vz1st = old_vz1st;

        while (!m_simpleMode and IsOwner())
        {
            new_vz1st = loco.GetEngineSetting("loco-auto-brake");
            if (Math.Fabs(new_vz1st - old_vz1st) > 1.0)
            {
                if (new_vz1st < old_vz1st) 	PlaySound("vz_o.wav");
                else						PlaySound("vz_t.wav");
                old_vz1st = new_vz1st;
            }
            Sleep(0.5);
        }
        m_brakeSounderThread = false;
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
	//Print("Als_Thread start");
		m_ALSG = true;
		GSTrackSearch GSTS;
		MapObject mo;
		float distance;
		int  alsCode = -1, alsCode_next = -1;
		bool autoblock, ps, nofr = false;
		bool isFrontmost;
		Locomotive curLoco;
		Signal signal;
		while (IsOwner() and m_cd.AKB_c and (m_cd.als or m_cd.als_c))
		{
			Sleep(0.5);
			if (!SyncTrain()) continue;
			curLoco = m_train.GetFrontmostLocomotive();
			bool isFrontmost = (loco == curLoco);
			//Print("Als_Thread::isFrontmost="+isFrontmost);
			if (m_alsThread_LocoChanged or isFrontmost != m_isFrontmost)
			{
				//Print("Als_Thread:m_alsThread_LocoChanged");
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
				bool  bVehicle = false, 
					  bSignal = false;
				GSTS = curLoco.BeginTrackSearch(curLoco.GetDirectionRelativeToTrain());
				while (true)
				{
					mo = GSTS.SearchNext();
					if (mo) distance = GSTS.GetDistance();
					if (!mo or distance > 1500)
					{
						m_speedLimit = 20;
						alsCode_next = alsCode = ALS_OC;
						break;
					}
					
					if (mo.isclass(Vehicle))
					{
						m_speedLimit = 20;
						alsCode_next = alsCode = ALS_0;
						m_nextSignal = null;
						bVehicle = true;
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
								if (m_nextSignal) 
									autoblock = m_nextSignal.GetProperties().GetNamedTagAsInt("autoblock");
								else
									autoblock = props.GetNamedTagAsInt("autoblock");
									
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
								//autoblock = props.GetNamedTagAsInt("autoblock");
								//Print("Als_Thread::alsCode="+alsCode+",alsCode_next="+alsCode_next+",autoblock="+autoblock+",signal="+signal.GetName()+",distance="+GSTS.GetDistance());
								if (!m_arsStopping and !nofr) 
								{
									m_speedLimit = CalcSpeedLimit(alsCode, alsCode_next, ps);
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
				SetAls(alsCode, alsCode_next, autoblock);
			}
			if (!nofr and m_train.GetAutopilotMode() == Train.CONTROL_MANUAL)  Ars();
		}
		InitLampsAls(true);
		m_ALSG = false;
	//Print("Als_Thread end");
	}

	thread void RealisticModeThread(void)
	{	
		if (!m_controlThread and m_workMode)
		{
			m_controlThread = true;
			int  kv_pos, kv_pos_old = m_cd.kvPos;
			float a = 0.0;
          	bool vz1_locked = false;
          	bool add = false, cm = false;
          	float fval, tadd = 0.0;
			int cpos = 0, cposc = 0;
			float prevVelMs = 0.0;
			bool hasPrevVel = false;
			int logv;
			float lastHudThrottle = loco.GetEngineSetting("throttle");
			float lastHudTrainBr  = loco.GetEngineSetting("train-auto-brake");
			float lastHudDynBr    = loco.GetEngineSetting("dynamic-brake");
			float lastHudLocoBr   = loco.GetEngineSetting("loco-auto-brake");

			while (m_workMode and IsOwner())
			{				
            	Sleep(0.05);
				Train train = SyncTrain();
				if (!train) continue;

				// 1. Считываем изменения ползунков HUD, если игрок их подвинул
				float curHudThrottle = loco.GetEngineSetting("throttle");
				if (Math.Fabs(curHudThrottle - lastHudThrottle) > 0.15 and Math.Fabs(curHudThrottle - m_throttleEngineValue) > 0.15)
				{
					// Ползунок скорости задаёт только положительные позиции (0..3)
					int hudPos = 0;
					if (curHudThrottle >= 5.5) hudPos = 3;
					else if (curHudThrottle >= 2.5) hudPos = 2;
					else if (curHudThrottle > 0.2) hudPos = 1;
					SetKvPos(hudPos);
					if (hudPos >= 0) ResetBrakesOnZero();
				}

				float curHudTrainBr = loco.GetEngineSetting("train-auto-brake");
				float curHudDynBr   = loco.GetEngineSetting("dynamic-brake");
				float curHudLocoBr  = loco.GetEngineSetting("loco-auto-brake");

				if (Math.Fabs(curHudTrainBr - lastHudTrainBr) > 0.08 and Math.Fabs(curHudTrainBr - m_cd.brakeLevel * 4.0) > 0.08)
					SetBrakeLevel(curHudTrainBr / 4.0, true);
				else if (Math.Fabs(curHudDynBr - lastHudDynBr) > 0.15 and Math.Fabs(curHudDynBr - m_cd.brakeLevel * 8.0) > 0.15)
					SetBrakeLevel(curHudDynBr / 8.0, true);
				else if (!vz1_locked and Math.Fabs(curHudLocoBr - lastHudLocoBr) > 2.0 and Math.Fabs(curHudLocoBr - m_cd.brakeLevel * 100.0) > 2.0)
					SetBrakeLevel(curHudLocoBr / 100.0, true);

				cm = !cm;             
            	tadd = 0.0;
            	float vel = Math.Fabs(loco.GetVelocity() * 3.6);            	
				
				if (m_arsStopping) kv_pos = -3;
				else			   kv_pos = m_cd.kvPos;
				
				if (kv_pos_old >= 0 and kv_pos < 0) SetLampsOnThrottleDown();
				else if (kv_pos_old < 0 and kv_pos >= 0) SetLampsOnThrottleUp();
				
       			kv_pos_old = kv_pos;
			
				if (vel > 0.1)
				{
					if (vz1_locked)
						SetEngineSetting("loco-auto-brake", 100, "12");
					if ((kv_pos < -1) and (cposc > 16) and (a > -0.4))
						SetEngineSetting("loco-auto-brake", 100, "13");
				}			
			
				float brakeLvl = m_cd.brakeLevel;
				if (kv_pos == 0)
				{
					cpos = 1;
					cposc = 1;
					SetThrottleEngingSettings(0);
					if (brakeLvl <= 0.05)
						vz1_locked = false;
					SetLampsByThrottlePos(0);
				}
				else if (kv_pos == 1)
				{
					if (cpos == 0) 	cposc = 1;
					if (cposc > 0)  cpos = cposc;
					SetLampsByThrottlePos(1);
				}
				else if (kv_pos == 2 and cm)
				{
					if (cm)
					{
						cpos = (vel / 35.0) *24 + 6;
						if (cposc < 6)
							cposc = 6;
						if (cpos > 32)
							cpos = 32;
						if (cposc < cpos)
							++cposc;
						if ((cposc  < 32) and (loco.GetEngineParam("applied-force") < 33000) and (vel < 25))
							tadd = 8.0;
						SetLampsByThrottlePos(2);
					}
				}
				else if (kv_pos == 3)
				{					
					if (cm)
					{
						SetLampsByThrottlePos(3);
						if (cpos < 32)
							cpos = (vel / 35.0) *20 + 6;
						if (cpos >= 32)
							cpos = 32 + (vel - 32)*4 / 33.0;
						if (cpos > 36)
							cpos = 36;
						if (cposc < cpos)
							++cposc;
						if ((cposc  < 36) and (loco.GetEngineParam("applied-force") < 33000) and (vel < 30))
							tadd = 8.0;
					}
				}
				if (kv_pos > 0)
				{
					vz1_locked = false;
					if (brakeLvl > 0.0)
					{
						ResetBrakesOnZero();
						brakeLvl = 0.0;
					}
					float ttl = 0;
					if (cposc <= 1)
						ttl = 2.5;
					else if (cposc <= 32)
						ttl = 2.5 + (cposc / 32.0) * 3.5;
					else
						ttl = 6.0 + ((cposc - 32) / 4.0) * 2.0;

					if ((cpos - cposc > 0) and (cpos - cposc < 7))
						ttl = 8;					
					fval = ttl + tadd;
					if (kv_pos == 2)
						fval = fval * 1.3;
					else if (kv_pos == 3)
						fval = fval * 1.6;
					if (fval > 8.0)
						fval = 8.0;
					SetThrottleEngingSettings(fval);
				}
          		a = (-0.06 - cposc*0.17/18.0) * (vel - (35 - cposc*35/18.0));
          		if (a > 0) a = 0;
				if (kv_pos == -1)
				{
					SetLampsByThrottlePos(-1);
					SetEngineSetting("dynamic-brake", 1, "20");
					if (!vz1_locked and brakeLvl == 0.0)
						SetEngineSetting("loco-auto-brake", 0, "22");
					a = -0.35;
					add = false;
				}					
				else if (kv_pos == -2)
				{
					SetLampsByThrottlePos(-2);
					SetEngineSetting("dynamic-brake", 2, "23");
					if (cm and cposc < 18)	cposc++;
					a = -0.75;
					add = true;
				}
				else if (kv_pos == -3)
				{
					SetEngineSetting("dynamic-brake", 3, "23");
					cpos = 18;
					if (cposc < 18) ++cposc;
					SetLampsByThrottlePos(-3);
					a = -1.15;
					if (vel < 5.0)
						SetEngineSetting("loco-auto-brake", 100, "25");
				}

				bool applyBrake = (brakeLvl > 0.05);
				if (kv_pos < 0 and applyBrake)
				{
					float pneumaticDecel = -1.3 * brakeLvl;
					if (pneumaticDecel < a)
						a = pneumaticDecel;
				}
				else if (kv_pos == 0 and applyBrake)
				{
					a = -1.3 * brakeLvl;
				}

				float curVelMs = loco.GetVelocity();
				if (kv_pos == 0 and !applyBrake and vel > 1.5 and !vz1_locked)
				{
					if (hasPrevVel)
					{
						float dv = curVelMs - prevVelMs;
						if (Math.Fabs(dv) < 0.5)
						{
							train.AddVelocity(-dv * 0.72);
							curVelMs = loco.GetVelocity();
						}
					}
					prevVelMs = curVelMs;
					hasPrevVel = true;
				}
				else
				{
					hasPrevVel = false;
				}

				if (kv_pos < 0 or (kv_pos == 0 and applyBrake))
				{
					if ((vel < 1.5) and (kv_pos <= -2 or brakeLvl >= 0.45))
						vz1_locked = true;
					if (a < -1.4)	a = -1.4;
					else if (a > 0)	a = 0;		 
					if (kv_pos < 0)
						SetThrottleEngingSettings(-5);
					logv = 1;
					if (curVelMs < 0) logv = -1;
					if (!loco.GetDirectionRelativeToTrain()) logv =- logv;
					
					float stepDv = Math.Fabs(a * 0.05);
					if (Math.Fabs(curVelMs) <= stepDv or vel < 0.3)
					{
						train.AddVelocity(-curVelMs);
						if (kv_pos <= -2 or brakeLvl >= 0.45)
							vz1_locked = true;
					}
					else
					{
						train.AddVelocity(logv * a * 0.05);
					}
				}

				lastHudThrottle = loco.GetEngineSetting("throttle");
				lastHudTrainBr  = loco.GetEngineSetting("train-auto-brake");
				lastHudDynBr    = loco.GetEngineSetting("dynamic-brake");
				lastHudLocoBr   = loco.GetEngineSetting("loco-auto-brake");
          	}			
            if (IsOwner())
            {
                SetEngineSetting("dynamic-brake", 0, "27");
                SetThrottleEngingSettings(0);
            }       	
		}
		m_controlThread = false;
	}
		
	thread void SpeedThread()
	{
		int currentSpeed = 0;
		int nextSpeed = 0;
		int speedCounter = 0;
		int lsdCounter = 0;				
		while (IsOwner() and m_cd.AKB_c)
		{
		// update speedometer
			currentSpeed = GetCurrentSpeed();
			if (nextSpeed != currentSpeed and (speedCounter > 2 or currentSpeed == 0))
			{
				UpdateSpeedIndicators(false);
				speedCounter = 0;
			}
			nextSpeed = GetCurrentSpeed();
			++speedCounter;			
			if (++lsdCounter > 5)
			{
				lsdCounter = 0;
				bool elecBrake = (GetThrottlePosition() < 0 or m_arsStopping);
				SetLkt(elecBrake or loco.GetBrakeCylinderPressure() > 0.001200);	
			}			
			Sleep(0.1);
		}
		UpdateSpeedIndicators(true);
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
		SetLkt(true);
		SetLst(true);
		Sleep(0.05);
		SetLkvc(true);
		Asset asset = GetAsset();
		while (m_arsStart)
		{
			PlaySound("ars.wav");
			Sleep(0.35);
		}
		PlaySound("ars_end.wav");		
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
		Sleep(0.05);
		SetLkt(false);
	}
	
	// updater
	public void Update()
	{
		inherited();
		if (!IsActive()) return;
		SyncTrain();
		SetTextureSelfIllumination("k_body01",-0.1,-0.1,-0.15);
		SetTextureSelfIllumination("k_windows01-k_windows01a",-0.1,-0.1,-0.15);	
		SetArsTextures();
		if (!m_ReverserThread)
			SetLsdState();
	}
	
	// Change state handlers
	void SalonChanged()
	{
		if (m_cd.salon) m_cd.salon_c = true;
		else
		{
			CyriCabinData ccd = GetOppositeCabinData();
			m_cd.salon_c = (ccd and ccd.salon);
		}
		if (m_cd.AKB_c and m_cd.salon_c)
			PostMessageToVehicles("salon_on");
		else
			PostMessageToVehicles("salon_off");
	}
	
	void VusChanged()
	{
		if (m_cd.AKB_c and SyncTrain())
			m_train.SetHighBeams(m_cd.vus);
	}
	
	void FaryChanged()
	{
		int rev = loco.GetEngineSetting("reverser");
		if (m_cd.AKB_c and m_cd.fary)
		{
			if (rev == Train.TRACTION_REVERSE)
				PostMessageToVehicles("fary_rev");
			else
				PostMessageToVehicles("fary_on");
		}
		else
		{
			PostMessageToVehicles("fary_off");
		}
	}
	
	void CabinLightChanged()
	{
		int n;
		if (m_cd.cabinlight and m_cd.AKB_c)
		{
			SetTextureSelfIllumination("k_cab01",0.1,0.1,0.05);
			SetTextureSelfIllumination("k_cab02",0.1,0.1,0.05);
			SetTextureSelfIllumination("k_cab04",0.1,0.1,0.05);
			for(n=0; n < 140; n++)
				SetFXTextureReplacement("k_cab01-"+n,m_textures,1);
			for(n=0; n < 5; n++)
			{
				SetFXTextureReplacement("k_cab02-"+n,m_textures,2);
				SetFXTextureReplacement("k_cab04-"+n,m_textures,4);
			}
		}
		else
		{
			SetTextureSelfIllumination("k_cab01",-0.1,-0.1,-0.15);
			SetTextureSelfIllumination("k_cab02",-0.1,-0.1,-0.15);
			SetTextureSelfIllumination("k_cab04",-0.1,-0.1,-0.15);
			for(n=0; n < 140; n++)
				SetFXTextureReplacement("k_cab01-"+n,null,0);
			
			for(n=0; n < 5; n++)
			{
				SetFXTextureReplacement("k_cab02-"+n,null,0);
				SetFXTextureReplacement("k_cab04-"+n, null, 0);
			}
		}
	}
	
	void PultLightChanged()
	{
		int n;
		if (m_cd.pultlight and m_cd.AKB_c)
		{
			SetMeshVisible("priblights", true, 0);
			SetTextureSelfIllumination("k_cab03",0.1,0.1,0.1);
			for(n=0; n < 7; n++) SetFXTextureReplacement("k_cab03-"+n,m_textures,3);
		}
		else
		{
			SetMeshVisible("priblights", false, 0);
			SetTextureSelfIllumination("k_cab03",-0.15,-0.15,-0.2);
			for(n=0; n < 7; n++) SetFXTextureReplacement("k_cab03-"+n,null,0);
		}
	
	}
	
	void KvtPressed()
	{
		if (m_arsStopping and GetThrottlePosition() <= 0)
		{
			int speed = GetCurrentSpeed();
			if (speed <= m_speedLimit)
				m_arsStopping = false;
			return;
		}
		if (m_arsStart)
		{
			m_arsStart = false;
			Als_Thread();
		}
	}
	
	void ArsChanged(bool restore)
	{
		if (m_cd.ars) m_cd.ars_c = true;
		else if (IsLastVehicle())
		{
			CyriCabinData ccd = GetOppositeCabinData();
			m_cd.ars_c = (ccd and ccd.ars);
		}
		else 
		{
			m_cd.ars_c = false;
		}
		bool enabled = m_cd.AKB_c and m_cd.ars_c and m_cd.rc1;
		SetLampArs(enabled);
		m_arsStopping = false;
		if (enabled)
		{
			if (m_cd.ars) 
			{
				if (!(restore or m_simpleMode))	ArsStartThread();
				//Als_Thread();
			}
			else m_arsStart = false;
		}
		else
		{
			m_arsStart = false;			
		}
	}
	
	void AlsChanged()
	{				
		if (m_cd.als) m_cd.als_c = true;
		else if (IsLastVehicle())
		{
			CyriCabinData ccd = GetOppositeCabinData();
			m_cd.als_c = (ccd and ccd.als);
		}
		else 
		{
			m_cd.als_c = false;
		}
		
		if (!(m_cd.AKB_c and m_cd.als_c)) InitLampsAls(true);
		else							  Als_Thread();
	}
	
	void BpsnChanged()
	{
		if (m_cd.bpsn) m_cd.bpsn_c = true;
		else
		{
			if (IsLastVehicle())
			{
				CyriCabinData ccd = GetOppositeCabinData();
				m_cd.bpsn_c = (ccd and ccd.bpsn);
			}
			else m_cd.bpsn_c = false;
		}
		
		SetWorkMode();
//Print("BpsnChanged:"+m_cd.AKB_c);
		if (m_cd.bpsn_c)
		{
			RealisticModeThread();
			if (m_cd.AKB_c) PostMessageToVehicles("BPSN_on");				
		}
		else
		{
			PostMessageToVehicles("BPSN_off");
		}
		FaryChanged();
		SalonChanged();
	}
	
	void MotCompChanged()
	{
		if (m_cd.mot_comp) m_cd.mot_comp_c = true;
		else
		{
			if (IsLastVehicle())
			{
				CyriCabinData ccd = GetOppositeCabinData();
				m_cd.mot_comp_c = (ccd and ccd.mot_comp);
			}
			else m_cd.mot_comp_c = false;
		}
		SetWorkMode();
		CompressorThread();
		if (m_cd.mot_comp_c) RealisticModeThread();
		if (m_cd.AKB_c and m_cd.mot_comp_c and m_cd.compressor)		
		{
			PostMessageToVehicles("MK_on");
		}
		else 
		{
			PostMessageToVehicles("MK_off");
			if (m_cd.compressor) 
				GetNamedControl("bb-rezkomp").SetValue(0);
		}
	}
	
	void Rc1Changed()
	{
	}
	
	void BatteryChanged(bool restore)
	{
		bool electro = m_cd.AKB_c;
		if (m_cd.AKB) m_cd.AKB_c = true;
		else
		{
			if (IsLastVehicle())
			{
				CyriCabinData ccd = GetOppositeCabinData();
				m_cd.AKB_c = (ccd and ccd.AKB);
//Print("BatteryChanged:m_cd.AKB_c ="+m_cd.AKB_c);
			}
			else m_cd.AKB_c = false;			
		}
		SetDoorsLamps();
//Print("BatteryChanged:"+m_cd.AKB+",restore="+restore);
		SetWorkMode();		
		if (!restore)
		{
//Print("BatteryChanged:"+m_cd.AKB);
			ArsChanged(false);
			AlsChanged();
			PultLightChanged();
			CabinLightChanged();
			BpsnChanged();
			MotCompChanged();
			VusChanged();
		}		
        if (electro != m_cd.AKB_c or restore)
        {
            if (m_cd.AKB_c)
            {
                PostMessageToVehicles("electro_on");
                InitSpeedControls();
                SpeedThread();
                RealisticModeThread();
                CompressorThread();
            }
            else
            {
                InitLamps();
                PostMessageToVehicles("electro_off");
            }
        }
		if (m_cd.AKB_c)
			ReverserThread();
	}
	
	void  SetPowerOn()
	{
	//Print("SetPowerOn");
		if (!m_cd.AKB)
		{
			GetNamedControl("battery").SetValue(1);
			m_cd.AKB = true;
			BatteryChanged(true);
		}
		if (!m_cd.salon)
		{
			m_cd.salon = true;
			GetNamedControl("ts-salon").SetValue(1);
			SalonChanged();
		}
		if (!m_cd.fary)
		{
			m_cd.fary = true;
			GetNamedControl("ts-fary").SetValue(1);
			FaryChanged();		
		}
		if (!m_cd.vus)
		{
			m_cd.vus = true;
			GetNamedControl("ts-vus").SetValue(1);
			VusChanged();
		}		
		if (!m_cd.pultlight)
		{
			m_cd.pultlight = true;
			GetNamedControl("ts-pult").SetValue(1);
			PultLightChanged();
		}
		if (!m_cd.cabinlight)
		{
			m_cd.cabinlight = true;
			GetNamedControl("ts-cabin").SetValue(1);
			CabinLightChanged();
		}
		if (!m_cd.bpsn)
		{
			m_cd.bpsn = true;
			GetNamedControl("ts-bp").SetValue(1);
			BpsnChanged();
		}
		if (!m_cd.als)
		{
			m_cd.als = true;
			GetNamedControl("ts-als").SetValue(1);
			AlsChanged();		
		}
		if (!m_cd.ars)
		{
			m_cd.ars = true;
			GetNamedControl("ts-ars").SetValue(1);
			ArsChanged(m_simpleMode);
		}
		GetNamedControl("reverser_lever").SetValue(Train.TRACTION_FORWARD);
		loco.SetEngineSetting("reverser", Train.TRACTION_FORWARD);
		FaryChanged();
	}
		
	void  SetPowerOff(bool all)
	{
	//Print("SetPowerOff:all="+all);
		if (all)
		{
			if (m_cd.AKB)
			{
				GetNamedControl("battery").SetValue(0);
				m_cd.AKB = false;
				BatteryChanged(true);
			}
			if (m_cd.salon)
			{
				m_cd.salon = false;
				GetNamedControl("ts-salon").SetValue(0);
				SalonChanged();
			}
			if (m_cd.fary)
			{
				m_cd.fary = false;
				GetNamedControl("ts-fary").SetValue(0);
				FaryChanged();		
			}
			if (m_cd.vus)
			{
				m_cd.vus = false;
				GetNamedControl("ts-vus").SetValue(0);
				VusChanged();
			}			
			if (m_cd.pultlight)
			{
				m_cd.pultlight = false;
				GetNamedControl("ts-pult").SetValue(0);
				PultLightChanged();
			}
		}
		if (m_cd.cabinlight)
		{
			m_cd.cabinlight = false;
			GetNamedControl("ts-cabin").SetValue(0);
			CabinLightChanged();
		}
		if (m_cd.bpsn)
		{
			m_cd.bpsn = false;
			GetNamedControl("ts-bp").SetValue(0);
			BpsnChanged();
		}
		if (m_cd.als)
		{
			m_cd.als = false;
			GetNamedControl("ts-als").SetValue(0);
			AlsChanged();		
		}
		if (m_cd.ars)
		{
			m_cd.ars = false;
			GetNamedControl("ts-ars").SetValue(0);
			ArsChanged(true);
		}
		GetNamedControl("reverser_lever").SetValue(Train.TRACTION_NEUTRAL);
		loco.SetEngineSetting("reverser", Train.TRACTION_NEUTRAL);
		FaryChanged();
	}
		
	void  SetTrainPowerState(bool powerOn)
	{
		if (!SyncTrain() or m_train.GetTrainVelocity()) return;
		if (powerOn) SetPowerOn();
		else		 SetPowerOff(true);
	}

	void PushDoorsStateToOpposite()
	{
		CyriCabinData ccd = GetOppositeCabinData();
		if (ccd and ccd != m_cd)
		{
			ccd.doors_left_opened  = m_cd.doors_right_opened;
			ccd.doors_right_opened = m_cd.doors_left_opened;
		}
	}

	void DoorsControl(bool open, bool left)
	{
		Print("DoorsControl:open="+open+",left="+left);
		if (open)
		{	
			if (left and !m_cd.doors_left_opened)
			{
				TrainDoorsOperate(/*open=*/true, /*right=*/false);
				m_cd.selfDoorMsgCount++;
				PostBroadcastTrainMessage("OpenDoorsLeft");
				m_cd.doors_left_opened = true;
				SetLsd(false);
			}
			if (!left and !m_cd.doors_right_opened)
			{
				TrainDoorsOperate(/*open=*/true, /*right=*/true);
				m_cd.selfDoorMsgCount++;
				PostBroadcastTrainMessage("OpenDoorsRight");
				m_cd.doors_right_opened = true;
				SetLsd(false);
			}
		}
		else //close
		{				
			if (m_cd.doors_left_opened or m_cd.doors_right_opened)
			{
				TrainDoorsOperate(/*open=*/false, /*right=*/false);
				m_cd.selfDoorMsgCount++;
				PostBroadcastTrainMessage("CloseDoors");
				m_cd.doors_left_opened = m_cd.doors_right_opened = false;
				SetLsd(true);
			}
		}
		PushDoorsStateToOpposite();
		SetDoorsLamps();
	}

	void SyncState()
	{
//Print("SyncState");
		if (!IsLastVehicle()) return;
		BatteryChanged(true);
		AlsChanged();
		ArsChanged(true);
		BpsnChanged();
		MotCompChanged();
		SalonChanged();
	}
	
	void SyncDoorsState()
	{
		CyriCabinData ccd = GetOppositeCabinData();
		if (ccd and ccd != m_cd)
		{
			m_cd.doors_left_opened  = ccd.doors_right_opened;
			m_cd.doors_right_opened = ccd.doors_left_opened;
		}
	}
	
	void SetThrottle(int n)
	{		
		loco.SetEngineSetting("throttle", m_throttleEngineValue);
		bool changed = false;
		float value = m_throttle.GetValue();
		if (n > 0)
		{
			if (value < KB_X3)
			{
				changed = true;
				value = value + 1;
				if (value > KB_X3) value = KB_X3;
			}
		}
		else if (n < 0)
		{
			if (value > KB_T2) 
			{
				changed = true;
				value = value - 1;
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
			m_throttle.SetValue(value);
			PlaySound("kontroler.wav");
			int oldPos = m_cd.kvPos;
			int newPos = GetThrottlePosition();
			SetKvPos(newPos);
			if (newPos == 0 and oldPos != 0)
				ResetBrakesOnZero();
		}
	}
	
	void  SetSimpleMode(bool value)
	{		
		if (m_simpleMode == value) return;
		m_simpleMode = value;
		SetWorkMode();
		if (value)
		{
			SimpleModeThread();
		}
		else
		{
			PostMessage(null, "DriverMode", "Realistic", 0.2);
			PostMessageToVehicles("simple_off");
			RealisticModeThread();
			BrakeSounderThread();
			CompressorThread();
		}
	}
	
	public void UserSetControl(CabinControl p_control, float p_value)
	{ 
		if (m_simpleMode) SetSimpleMode(false);	
		if (!SyncTrain()) return;
		string name = p_control.GetName();
		
	Print("UserSetControl:"+name+":"+p_value+",trainBrake="+m_cd.trainBrake);
	
		if (name == "kontroler") //контроллер
		{
			PlaySound("kontroler.wav");
			m_cd.kb = p_value;
			int oldPos = m_cd.kvPos;
			int newPos = GetThrottlePosition();
			m_cd.kvPos = newPos;
			if (newPos == 0 and oldPos != 0)
				ResetBrakesOnZero();
		}
		else if (name == "reverser_lever") //реверсер
		{
			PlaySound("revers_1.wav");
			SetEngineSetting("reverser", p_value, "0");
			FaryChanged();
		}
		else if (name == "trainbrake_lever") //тормоз
		{
			if (Math.Fabs(m_cd.trainBrake - p_value) > 0.05)
			{
				PlaySound("kran013.wav");
				m_cd.trainBrake = p_value;
			}
			float lvl = CalcBrakeLevelFromLever(p_value);
			SetBrakeLevel(lvl, false);
		}
		else if (name == "ts-ars") //тумблер "АРС"
		{
			PlaySound("tumbler02.wav");
			m_cd.ars = (p_value > 0.5);
			ArsChanged(false);
		}
		else if (name == "ts-als") //тумблер "АЛС"
		{
			PlaySound("tumbler02.wav");
			m_cd.als = (p_value > 0.5);
			AlsChanged();
		}
		else if (name == "br-kvt") //кнопка КВТ (кнопка восприятия торможения)
		{
			PlaySound("button01.wav");
			//m_arsStart = false;
			KvtPressed();
		}
		else if (name == "ts-pult") //тумблер "ОСВЕЩЕНИЕ ПУЛЬТА"
		{
			PlaySound("tumbler02.wav");
			m_cd.pultlight = (p_value > 0.5);
			PultLightChanged();
		}
		else if (name == "ts-cabin") //тумблер "ОСВЕЩЕНИЕ КАБИНЫ"
		{
			PlaySound("tumbler02.wav");
			m_cd.cabinlight = (p_value > 0.5);
			CabinLightChanged();
		}
		else if (name == "b-cldoor") //тумблер "ЗАКРЫТИЕ ДВЕРЕЙ"
		{
			PlaySound("tumbler02.wav");
			m_cd.blk_doors = (p_value < 0.5);
			if (m_cd.AKB_c and m_cd.blk_doors)
				DoorsControl(/*open=*/false, /*left=*/false);
			else
				SetDoorsLamps();
		}
		else if (name == "ts-lrdoor") //тумблер "ПРАВЫЕ/ЛЕВЫЕ" двери
		{
			PlaySound("tumbler02.wav");
			m_cd.ts_lr_doors = (p_value > 0.5);
			SetDoorsLamps();
		}
		else if (name == "bb-ldoorr" or name == "bb-ldoor") //кнопка "ОТКРЫТЬ ЛЕВЫЕ ДВЕРИ"
		{
//	Print("Open left:m_cd.blk_doors="+m_cd.blk_doors+",m_cd.ts_lr_doors="+m_cd.ts_lr_doors);
			PlaySound("button01.wav");
			if (m_cd.AKB_c and !m_cd.blk_doors and !m_cd.ts_lr_doors and !IsReverserNeutral())
			{
				if ((name == "bb-ldoorr" and m_cd.kryshka_lr) or (name == "bb-ldoor" and m_cd.kryshka_l))
					DoorsControl(/*open=*/true, /*left=*/true);
			}
		}
		else if (name == "bb-rdoor") //кнопка "ОТКРЫТЬ ПРАВЫЕ ДВЕРИ"
		{
			PlaySound("button01.wav");
//	Print("Open right:m_cd.blk_doors="+m_cd.blk_doors+",m_cd.ts_lr_doors="+m_cd.ts_lr_doors);
			if (m_cd.AKB_c and !m_cd.blk_doors and m_cd.kryshka_r and m_cd.ts_lr_doors and !IsReverserNeutral())
			{
				DoorsControl(/*open=*/true, /*left=*/false);
			}			
		}
		else if (name == "bb-rezclosedoor") //кнопка "РЕЗЕРВНОЕ ЗАКРЫТИЕ ДВЕРЕЙ"
		{
			PlaySound("button01.wav");
			if (m_cd.AKB_c and !IsReverserNeutral())
			{
//	Print("Close reserv:m_cd.blk_doors="+m_cd.blk_doors+",m_cd.ts_lr_doors="+m_cd.ts_lr_doors);
				DoorsControl(/*open=*/false, /*left=*/false);
			}
		}
		else if (name == "kryshka-l")     m_cd.kryshka_l  = (p_value > 0.5);
		else if (name == "kryshka-lr")    m_cd.kryshka_lr = (p_value > 0.5);
		else if (name == "kryshka-r")     m_cd.kryshka_r  = (p_value > 0.5);
		else if (name == "ts-bp")
		{
			PlaySound("tumbler02.wav");
			m_cd.bpsn = (p_value > 0.5);
			BpsnChanged();
		}
		else if (name == "ts-vklmotkomp") 
		{
			PlaySound("tumbler02.wav");
			m_cd.mot_comp = (p_value > 0.5);
			MotCompChanged();
		}
		else if (name == "bb-rezkomp")
		{
			PlaySound("tumbler02.wav");
			m_cd.compressor = (p_value > 0.5);
			MotCompChanged();
		}
		else if (name == "rc-1")
		{
			PlaySound("ruchbatt.wav");
			m_cd.rc1 = (p_value > 0.5);
			Rc1Changed();
		}
		else if (name == "bb-zvonok")
		{
			if (m_cd.AKB_c) m_train.SoundHorn();
		}
		else if (name == "battery") //тумблер "БАТАРЕИ"
		{
			PlaySound("ruchbatt.wav");
			m_cd.AKB = (p_value > 0.5);
			BatteryChanged(false);
		}
		else if (name == "ts-fary")
		{
			PlaySound("tumbler02.wav");
			m_cd.fary = (p_value > 0.5);
			FaryChanged();
		}
		else if (name == "ts-vus")
		{
			PlaySound("tumbler02.wav");
			m_cd.vus = (p_value > 0.5);
			VusChanged();		
		}
		else if (name == "ts-salon")
		{
			PlaySound("tumbler02.wav");
			m_cd.salon = (p_value > 0.5);
			SalonChanged();
		}
		else if (name == "tb-radio") //тумблер "Автоинформатор/радио" 
		{
			PlaySound("tumbler02.wav");
			m_cd.radio = (p_value > 0.5);
		}		
		// ...........
		else inherited(p_control, p_value);
	}

	void SyncOpenDoorsByCommand(bool right)
	{
		if ((!right and m_cd.doors_left_opened) or (right and m_cd.doors_right_opened)) return;		
		if (m_cd.blk_doors)
		{
			m_cd.blk_doors = false;
			GetNamedControl("b-cldoor").SetValue(1);
		}
		if (!right and !m_cd.doors_left_opened)
		{
			m_cd.doors_left_opened = true;
			if (m_cd.ts_lr_doors)
			{
				GetNamedControl("ts-lrdoor").SetValue(0);
				m_cd.ts_lr_doors = false;
			}
			if (m_cd.kryshka_r)
			{
				GetNamedControl("kryshka-r").SetValue(0);
				m_cd.kryshka_r = false;
			}
			if (!m_cd.kryshka_l and !m_cd.kryshka_lr) 
			{
				GetNamedControl("kryshka-l").SetValue(1);
				m_cd.kryshka_l = true;
			}
		}
		if (right and !m_cd.doors_right_opened)
		{
			m_cd.doors_right_opened = true;
			if (!m_cd.ts_lr_doors) 
			{
				GetNamedControl("ts-lrdoor").SetValue(1);
				m_cd.ts_lr_doors = true;
			}
			
			if (m_cd.kryshka_l) 
			{
				GetNamedControl("kryshka-l").SetValue(0);
				m_cd.kryshka_l = false;
			}
			if (m_cd.kryshka_lr)
			{
				GetNamedControl("kryshka-lr").SetValue(0);
				m_cd.kryshka_lr = false;
			}
			if (!m_cd.kryshka_r)
			{
				GetNamedControl("kryshka-r").SetValue(1);
				m_cd.kryshka_r = true;
			}
		}
		SetLsd(false);
		SetDoorsLamps();
	}

	void SyncCloseDoorsByCommand()
	{
		if (!m_cd.doors_left_opened and !m_cd.doors_right_opened) return;
		m_cd.doors_left_opened = m_cd.doors_right_opened = false;
		if (!m_cd.blk_doors)
		{
			m_cd.blk_doors = true;
			GetNamedControl("b-cldoor").SetValue(0);
		}
		if (m_cd.ts_lr_doors) 
		{
			GetNamedControl("ts-lrdoor").SetValue(0);
			m_cd.ts_lr_doors = false;
		}
		if (m_cd.kryshka_l)
		{
			GetNamedControl("kryshka-l").SetValue(0);
			m_cd.kryshka_l = false;
		}
		if (m_cd.kryshka_r)
		{
			GetNamedControl("kryshka-r").SetValue(0);
			m_cd.kryshka_r = false;
		}
		if (m_cd.kryshka_lr)
		{
			GetNamedControl("kryshka-lr").SetValue(0);
			m_cd.kryshka_lr = false;
		}
		SetLsd(true);
		SetDoorsLamps();
	}

	void OpenDoorsByCommand(bool right)
	{
		Print("OpenDoorsByCommand:right="+right);

		if ((!right and m_cd.doors_left_opened) or (right and m_cd.doors_right_opened)) return;

		if (!m_cd.AKB or IsReverserNeutral()) return;
		if (m_cd.blk_doors)
		{
			m_cd.blk_doors = false;
			GetNamedControl("b-cldoor").SetValue(1);
		}
		if (right)
		{
			if (!m_cd.ts_lr_doors) 
			{
				GetNamedControl("ts-lrdoor").SetValue(1);
				m_cd.ts_lr_doors = true;
			}
			
			if (m_simpleMode and m_cd.kryshka_l) 
			{
				GetNamedControl("kryshka-l").SetValue(0);
				m_cd.kryshka_l = false;
			}
			if (m_simpleMode and m_cd.kryshka_lr) 
			{
				GetNamedControl("kryshka-lr").SetValue(0);
				m_cd.kryshka_lr = false;
			}
			if (!m_cd.kryshka_r)
			{
				GetNamedControl("kryshka-r").SetValue(1);
				m_cd.kryshka_r = true;
			}
		}
		else //left
		{
			if (m_cd.ts_lr_doors)
			{
				GetNamedControl("ts-lrdoor").SetValue(0);
				m_cd.ts_lr_doors = false;
			}
			if (m_simpleMode and m_cd.kryshka_r)
			{
				GetNamedControl("kryshka-r").SetValue(0);
				m_cd.kryshka_r = false;
			}
			if (!m_cd.kryshka_l and !m_cd.kryshka_lr) 
			{
				GetNamedControl("kryshka-l").SetValue(1);
				m_cd.kryshka_l = true;
			}
		}
		DoorsControl(/*open=*/true, /*left=*/!right);	
	}
	
	void CloseDoorsByCommand() 
	{		
		//Print("CloseDoorsByCommand");

		if (!m_cd.AKB or IsReverserNeutral() or (!m_cd.doors_left_opened and !m_cd.doors_right_opened)) return;

		if (!m_cd.blk_doors)
		{
			m_cd.blk_doors = true;
			GetNamedControl("b-cldoor").SetValue(0);
		}
		if (m_simpleMode)
		{
			if (m_cd.ts_lr_doors) 
			{
				GetNamedControl("ts-lrdoor").SetValue(0);
				m_cd.ts_lr_doors = false;
			}
			if (m_cd.kryshka_l)
			{
				GetNamedControl("kryshka-l").SetValue(0);
				m_cd.kryshka_l = false;
			}
			if (m_cd.kryshka_r)
			{
				GetNamedControl("kryshka-r").SetValue(0);
				m_cd.kryshka_r = false;
			}
			if (m_cd.kryshka_lr)
			{
				GetNamedControl("kryshka-lr").SetValue(0);
				m_cd.kryshka_lr = false;
			}
		}
		DoorsControl(/*open=*/false, /*left=*/false);
	}

	void OnInformator()
	{
		Print("OnInformator:m_cd.AKB="+m_cd.AKB+",m_cd.radio="+m_cd.radio);
		if (!m_cd.AKB_c or m_cd.radio) return;
		PostBroadcastTrainMessage("Informator");
	}

	void DoorsControlByPressKey(bool right)
	{
		//Print("DoorsControlByPressKey:right="+right+",cd.doorright_open="+m_cd.doors_right_opened+",cd.doorleft_open="+m_cd.doors_left_opened);
		if ((right and m_cd.doors_right_opened) or (!right and m_cd.doors_left_opened))
			CloseDoorsByCommand();
		else 
			OpenDoorsByCommand(right);
	}

	void UserPressKey(string s)
	{		
		Print("UserPressKey:"+s);
		if (m_simpleMode) return;		
		// m_throttle		
		if (s == "train_cabin_throttle_up")			 SetThrottle(1); //W
		else if (s == "train_cabin_throttle_0")		 SetThrottle(0); //S
		else if (s == "train_cabin_throttle_down") 	 SetThrottle(-1);//X
		else if (s == "train_cabin_engine_on")		 SetTrainPowerState(true);  //Alt+'['
		else if (s == "train_cabin_engine_off")		 SetTrainPowerState(false); //Alt+']'
		//else if (s == "train_cabin_wipers_on");  //Alt+,
		//else if (s == "train_cabin_wipers_off"); //Alt+.
		else if (s == "train_cabin_aws_reset")		 KvtPressed();  //Alt+space
		else if (s == "train_cabin_hardware_0")		 DoorsControlByPressKey(false); //Alt+';'
		else if (s == "train_cabin_hardware_1")		 DoorsControlByPressKey(true);  //Alt+'''
		else if (s == "train_cabin_panel_lamp_test") OnInformator(); //Alt+'\'
		else inherited(s);
	}
	
	void SetHeadlightData()
	{
		if (!m_simpleMode or !SyncTrain()) return;
		int revState = loco.GetEngineSetting("reverser");
		bool headlight = m_train.GetHeadlightState();
		if (headlight)
		{
			if (!m_cd.AKB or revState == Train.TRACTION_NEUTRAL) SetPowerOn();
		}
		else if (revState != Train.TRACTION_NEUTRAL)
		{
			SetPowerOff(true);
		}
		m_cd.fary = m_cd.fary or headlight;
		m_cd.vus = m_train.GetHighBeams();
		if (m_cd.fary) 	GetNamedControl("ts-fary").SetValue(1);
		else			GetNamedControl("ts-fary").SetValue(0);
		if (m_cd.vus)  	GetNamedControl("ts-vus").SetValue(1);
		else			GetNamedControl("ts-vus").SetValue(0);
		if (headlight)			
		{
			GetNamedControl("reverser_lever").SetValue(Train.TRACTION_FORWARD);
			loco.SetEngineSetting("reverser", Train.TRACTION_FORWARD);
		}
	}
	
	void  ApplyCD()
	{
		if (m_cd.AKB)
		{
			GetNamedControl("battery").SetValue(1);
			BatteryChanged(true);
		}
		else
		{
			CabinLightChanged();
			PultLightChanged();
		}
		if (m_cd.ars)
		{
			GetNamedControl("ts-ars").SetValue(1);
			ArsChanged(true);
		}
		if (m_cd.als)
		{
			GetNamedControl("ts-als").SetValue(1);
			AlsChanged();
		}
		if (m_cd.pultlight)
		{
			GetNamedControl("ts-pult").SetValue(1);
			PultLightChanged();
		}
		if (m_cd.cabinlight)
		{
			GetNamedControl("ts-cabin").SetValue(1);
			CabinLightChanged();
		}
		SetHeadlightData();
		if (!m_cd.blk_doors)	GetNamedControl("b-cldoor").SetValue(1);
		if (m_cd.ts_lr_doors)	GetNamedControl("ts-lrdoor").SetValue(1);
		if (m_cd.kryshka_l)  	GetNamedControl("kryshka-l").SetValue(1);
		if (m_cd.kryshka_lr) 	GetNamedControl("kryshka-lr").SetValue(1);
		if (m_cd.kryshka_r) 	GetNamedControl("kryshka-r").SetValue(1);
		if (m_cd.bpsn)			GetNamedControl("ts-bp").SetValue(1);
		if (m_cd.mot_comp)		GetNamedControl("ts-vklmotkomp").SetValue(1);
		if (m_cd.compressor) 	GetNamedControl("bb-rezkomp").SetValue(1);
		if (m_cd.rc1) 			GetNamedControl("rc-1").SetValue(1);
		if (m_cd.salon)			GetNamedControl("ts-salon").SetValue(1);
		if (m_cd.vus)			GetNamedControl("ts-vus").SetValue(1);
		if (m_cd.radio)			GetNamedControl("tb-radio").SetValue(1);

		VusChanged();
		m_throttle.SetValue(m_cd.kb);
		m_cd.kvPos = GetThrottlePosition();
		CabinControl trainBrakeCtrl = GetNamedControl("trainbrake_lever");
		if (trainBrakeCtrl) trainBrakeCtrl.SetValue(m_cd.trainBrake);
		SetBrakeLevel(m_cd.brakeLevel, false);
	}

	void SetTrainEventHandlers(Train train) 
	{
		if (m_train and m_train.isclass(Train) and m_train != train)
		{
			Sniff(m_train, "Train", "", false);
			Sniff(m_train, "HorLift", "", false);
		}
		if (!train) return;

		Sniff(train, "Train", "NotifyHeadlights", true);
		Sniff(train, "Train", "NotifyBell", true);
		Sniff(train, "Train", "NotifyPantographs", true);
		Sniff(train, "Train", "StartedMoving", true);
		Sniff(train, "Train", "StartEngine", true);
		Sniff(train, "HorLift", null, true);
	}

	Train SyncTrain()
	{
		if (!loco) return null;
		Train train = loco.GetMyTrain();
		if (train and train != m_train)
		{
			SetTrainEventHandlers(train);
			m_train = train;
			m_alsThread_LocoChanged = true;
		}
		return train;
	}
	
	void InitCabinData()
	{
		CabinData cd = loco.GetCabinData();
		if (cd and cd.isclass(CyriCabinData))
		{
			m_cd = cast<CyriCabinData>(cd);
		}
		else
		{
			m_cd = new CyriCabinData();
			loco.SetCabinData(m_cd);
			CabinLightChanged();
			PultLightChanged();
		}
		m_generation = ++m_cd.generation;
	}

    public void Attach(GameObject obj)
    {
		inherited(obj);
		if (!IsActive()) return;
		Train train = SyncTrain();
		if (!train) return;
		m_cyriLoco = cast<CyriScriptSecondary>(loco);
		m_isFrontmost = (loco == train.GetFrontmostLocomotive());
		Print("Attach:m_isFrontmost"+m_isFrontmost);
		m_alsThread_LocoChanged = true;
	//Driver Mode
		SetSimpleMode(m_cyriLoco.IsSimpleMode());
	//Speed
		UpdateSpeedIndicators(true);
	// Lamps
		InitLamps();
	// Cabin Sway
		loco.SetRollBasedOnTrack(0.07);
		loco.SetCabinSwayAmount(40.0);
	// Other
		InitCabinData();
		InitLampsAls(true);
		SyncState();		
		SyncDoorsState();
		ApplyCD();		
		BrakeSounderThread();
		if (train.GetTrainVelocity()) DetectAutopilotThread();

		m_throttleEngineValue = loco.GetEngineSetting("throttle");
		ReverserThread();
		Styk();
		PostBroadcastTrainMessage("Attached");
	}
	
	void StartEngine() 
	{
		if (!SyncTrain()) return;
		Print("StartEngine:m_simpleMode="+m_simpleMode);
		if (m_simpleMode) 
		{
			m_train.SetHeadlightState(true);
			SetPowerOn();
		}		
		else 
		{
			SetTrainPowerState(true);
		}
	}

	void OnHeadlights()
	{
		if (!loco or !SyncTrain()) return;
//Print("OnHeadlights:"+m_train.GetHeadlightState());
		SetHeadlightData();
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
		
		if (!m_cd.AKB_c or !m_cd.fary or loco.GetEngineSetting("reverser") == Train.TRACTION_NEUTRAL)
		{
			m_train.SetHeadlightState(false);
		}
	}
	
	void OnBell()
	{
		if (!loco) return;
		World.PlaySound(GetAsset(),"sound/shortgudok.wav",1.0f,2,40,loco,"a.cabfront");
	}

	void OnCabMessage(Message msg)
	{
		if (!SyncTrain() or m_train != cast<Train>(msg.src)) return;

		bool isDoorMsg = (msg.minor == "CloseDoors" or msg.minor == "OpenDoorsLeft" or msg.minor == "OpenDoorsRight");
		if (isDoorMsg and m_cd and m_cd.selfDoorMsgCount > 0)
		{
			m_cd.selfDoorMsgCount--;
			return;
		}

		if (msg.minor == "CloseDoors") 			SyncCloseDoorsByCommand();
		else if (msg.minor == "OpenDoorsLeft")	SyncOpenDoorsByCommand(/*right=*/false);
		else if (msg.minor == "OpenDoorsRight")	SyncOpenDoorsByCommand(/*right=*/true);
	}
	
	void OnMessageFromTrain(Message msg)
	{
		string cmd = msg.minor;

		//Print("OnMessageFromTrain:"+cmd);	
		
		if (cmd == "StartEngine") 			StartEngine();
		else if (cmd == "NotifyHeadlights") OnHeadlights();
		else if (cmd == "NotifyBell")  		OnBell();
		else if (cmd == "StartedMoving") 	DetectAutopilotThread();
		else if (cmd == "HorLiftDoorsOpened") m_HorLiftDoorsOpened = true;
		else if (cmd == "HorLiftDoorsClosed") m_HorLiftDoorsOpened = false;
	}
	
	void OnDriverMode(Message msg) 
	{
		SetSimpleMode(msg.minor == "DCC");
	}

/*	
	void OnDriverModule(Message msg)
	{
		
		SetSimpleMode(true);
	}
*/	
	// constructor
	public void Init(void) 
	{
		inherited();	
		m_throttle = GetNamedControl("kontroler");
		m_textures = GetAsset().FindAsset("textures");	
//		AddHandler(me, "DriverModule", "DCC-Panel-Created", "OnDriverModule");
		AddHandler(me, "Cab", null, "OnCabMessage");
		AddHandler(me, "Train", null, "OnMessageFromTrain");
		AddHandler(me, "HorLift", null, "OnMessageFromTrain");
		AddHandler(me, "DriveMode", null, "OnDriverMode");
	}	
};
